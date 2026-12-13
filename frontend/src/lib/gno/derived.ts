/**
 * Derived reads for screens the realm has no single query for.
 *
 * The realm exposes no global recall index, no global transfer index and no
 * org-to-batch index. Every derived list here traverses public reads with a hard
 * cap and reports what it actually scanned, so a screen can say "partial" rather
 * than pretend a bounded walk is the whole chain.
 */

import type { MedRelayReader, ReadResult } from "@/lib/gno/adapter";
import type {
  Batch,
  BatchVerification,
  InventoryPosition,
  Organization,
  Product,
  Recall,
  Transfer,
  TraversalReport,
} from "@/lib/types/medrelay";

export const TRAVERSAL_CAPS = {
  organizations: 100,
  products: 200,
  batches: 500,
  transfers: 1000,
  recalls: 1000,
  /** Concurrent RPC reads per traversal. */
  concurrency: 6,
} as const;

export interface TraversalFailure {
  key: string;
  message: string;
}

export function readErrorMessage(result: ReadResult<unknown>): string {
  switch (result.status) {
    case "ok":
      return "";
    case "not_found":
      return "record not found";
    case "rpc_error":
      return result.message;
    case "malformed":
      return result.message;
    case "invalid_input":
      return result.message;
    default:
      return "unknown read failure";
  }
}

function makeReport(
  complete: boolean,
  scanned: number,
  capped: boolean,
  failures: number,
  notes: string[],
): TraversalReport {
  return {
    generatedAt: new Date().toISOString(),
    complete,
    scanned,
    capped,
    failures,
    notes,
  };
}

/** Runs `fn` over `items` with a bounded number of concurrent calls. */
export async function mapLimit<T, R>(
  items: readonly T[],
  limit: number,
  fn: (item: T, index: number) => Promise<R>,
): Promise<R[]> {
  const results = new Array<R>(items.length);
  let next = 0;
  const worker = async () => {
    for (;;) {
      const index = next;
      next += 1;
      if (index >= items.length) return;
      results[index] = await fn(items[index], index);
    }
  };
  await Promise.all(
    Array.from({ length: Math.min(Math.max(1, limit), items.length) }, () => worker()),
  );
  return results;
}

// ---- One batch, with its supplementary public reads ----

export interface BatchDetails {
  verification: ReadResult<BatchVerification>;
  /** Null when verification did not resolve a batch ID. */
  batch: ReadResult<Batch> | null;
  /** Null when the batch read did not resolve a product ID. */
  product: ReadResult<Product> | null;
}

export async function loadBatchDetails(reader: MedRelayReader, batchId: string): Promise<BatchDetails> {
  const verification = await reader.getBatchVerification(batchId);
  if (verification.status !== "ok") return { verification, batch: null, product: null };

  const batch = await reader.getBatch(verification.value.batchId);
  if (batch.status !== "ok") return { verification, batch, product: null };

  const product = await reader.getProduct(batch.value.productId);
  return { verification, batch, product };
}

// ---- A manufacturer's products and batches ----

export interface ManufacturerBatches {
  products: Product[];
  batches: Batch[];
  productResult: ReadResult<Product[]>;
  failures: TraversalFailure[];
  report: TraversalReport;
}

export async function loadManufacturerBatches(
  reader: MedRelayReader,
  manufacturerId: string,
): Promise<ManufacturerBatches> {
  const productResult = await reader.listProductsByManufacturer(manufacturerId);
  if (productResult.status !== "ok") {
    return {
      products: [],
      batches: [],
      productResult,
      failures: [],
      report: makeReport(false, 0, false, 1, ["product list read failed"]),
    };
  }

  const products = productResult.value.slice(0, TRAVERSAL_CAPS.products);
  const productsCapped = productResult.value.length > products.length;
  const failures: TraversalFailure[] = [];

  const lists = await mapLimit(products, TRAVERSAL_CAPS.concurrency, async (product) => {
    const result = await reader.listBatchesByProduct(product.id);
    if (result.status !== "ok") {
      failures.push({ key: `batches:${product.id}`, message: readErrorMessage(result) });
      return [] as Batch[];
    }
    return result.value;
  });

  const allBatches = lists.flat();
  const batches = allBatches.slice(0, TRAVERSAL_CAPS.batches);
  const batchesCapped = allBatches.length > batches.length;

  return {
    products: productResult.value,
    batches,
    productResult,
    failures,
    report: makeReport(
      !productsCapped && !batchesCapped && failures.length === 0,
      products.length,
      productsCapped || batchesCapped,
      failures.length,
      [
        productsCapped ? `only the first ${TRAVERSAL_CAPS.products} products were scanned` : "",
        batchesCapped ? `only the first ${TRAVERSAL_CAPS.batches} batches were scanned` : "",
      ].filter(Boolean),
    ),
  };
}

// ---- Inventory positions joined to their batch and product ----

export interface HeldBatch {
  position: InventoryPosition;
  batch: Batch | null;
  product: Product | null;
  batchError: string | null;
  productError: string | null;
}

export interface InventoryContext {
  positionsResult: ReadResult<InventoryPosition[]>;
  held: HeldBatch[];
  failures: TraversalFailure[];
  report: TraversalReport;
}

export async function loadInventoryContext(
  reader: MedRelayReader,
  organizationId: string,
): Promise<InventoryContext> {
  const positionsResult = await reader.listInventoryByOrganization(organizationId);
  if (positionsResult.status !== "ok") {
    return {
      positionsResult,
      held: [],
      failures: [],
      report: makeReport(false, 0, false, 1, ["inventory read failed"]),
    };
  }

  const positions = positionsResult.value.slice(0, TRAVERSAL_CAPS.batches);
  const positionsCapped = positionsResult.value.length > positions.length;
  const batchIds = Array.from(new Set(positions.map((position) => position.batchId)));
  const failures: TraversalFailure[] = [];

  const batches = await mapLimit(batchIds, TRAVERSAL_CAPS.concurrency, async (batchId) => {
    const result = await reader.getBatch(batchId);
    if (result.status !== "ok") {
      failures.push({ key: `batch:${batchId}`, message: readErrorMessage(result) });
      return null;
    }
    return result.value;
  });

  const batchById = new Map<string, Batch>();
  for (const batch of batches) {
    if (batch) batchById.set(batch.id, batch);
  }

  const productIds = Array.from(
    new Set(batches.filter((batch): batch is Batch => batch !== null).map((batch) => batch.productId)),
  );

  const products = await mapLimit(productIds, TRAVERSAL_CAPS.concurrency, async (productId) => {
    const result = await reader.getProduct(productId);
    if (result.status !== "ok") {
      failures.push({ key: `product:${productId}`, message: readErrorMessage(result) });
      return null;
    }
    return result.value;
  });

  const productById = new Map<string, Product>();
  for (const product of products) {
    if (product) productById.set(product.id, product);
  }

  const held: HeldBatch[] = positions.map((position) => {
    const batch = batchById.get(position.batchId) ?? null;
    const product = batch ? productById.get(batch.productId) ?? null : null;
    return {
      position,
      batch,
      product,
      batchError: batch ? null : failures.find((failure) => failure.key === `batch:${position.batchId}`)?.message ?? "unavailable",
      productError: batch && !product ? failures.find((failure) => failure.key === `product:${batch.productId}`)?.message ?? "unavailable" : null,
    };
  });

  return {
    positionsResult,
    held,
    failures,
    report: makeReport(
      !positionsCapped && failures.length === 0,
      batchIds.length + productIds.length,
      positionsCapped,
      failures.length,
      positionsCapped ? [`only the first ${TRAVERSAL_CAPS.batches} positions were scanned`] : [],
    ),
  };
}

// ---- All transfers, reconstructed from per-organization reads ----

export interface AllTransfers {
  transfers: Transfer[];
  failures: TraversalFailure[];
  report: TraversalReport;
}

export async function loadAllTransfers(
  reader: MedRelayReader,
  organizations: Organization[],
): Promise<AllTransfers> {
  const scoped = organizations.slice(0, TRAVERSAL_CAPS.organizations);
  const orgCapped = organizations.length > scoped.length;
  const failures: TraversalFailure[] = [];

  const lists = await mapLimit(scoped, TRAVERSAL_CAPS.concurrency, async (org) => {
    const result = await reader.listTransfersByOrganization(org.id);
    if (result.status !== "ok") {
      failures.push({ key: `transfers:${org.id}`, message: readErrorMessage(result) });
      return [] as Transfer[];
    }
    return result.value;
  });

  const byId = new Map<string, Transfer>();
  for (const transfer of lists.flat()) {
    byId.set(transfer.id, transfer);
  }

  const all = Array.from(byId.values());
  const transfers = all.slice(0, TRAVERSAL_CAPS.transfers);
  const transferCapped = all.length > transfers.length;

  return {
    transfers,
    failures,
    report: makeReport(
      !orgCapped && !transferCapped && failures.length === 0,
      scoped.length,
      orgCapped || transferCapped,
      failures.length,
      [
        orgCapped ? `only the first ${TRAVERSAL_CAPS.organizations} organizations were scanned` : "",
        transferCapped ? `only the first ${TRAVERSAL_CAPS.transfers} transfers are listed` : "",
      ].filter(Boolean),
    ),
  };
}

// ---- Known recalls, reconstructed manufacturer → product → batch → recall ----

export interface RecallWithBatch {
  recall: Recall;
  batch: Batch | null;
}

export interface KnownRecalls {
  recalls: RecallWithBatch[];
  failures: TraversalFailure[];
  report: TraversalReport;
}

export async function loadKnownRecalls(
  reader: MedRelayReader,
  organizations: Organization[],
): Promise<KnownRecalls> {
  const manufacturers = organizations
    .filter((org) => org.type === "Manufacturer")
    .slice(0, TRAVERSAL_CAPS.organizations);
  const manufacturerCapped = organizations.filter((org) => org.type === "Manufacturer").length > manufacturers.length;
  const failures: TraversalFailure[] = [];

  const productLists = await mapLimit(manufacturers, TRAVERSAL_CAPS.concurrency, async (org) => {
    const result = await reader.listProductsByManufacturer(org.id);
    if (result.status !== "ok") {
      failures.push({ key: `products:${org.id}`, message: readErrorMessage(result) });
      return [] as Product[];
    }
    return result.value;
  });

  const allProducts = productLists.flat();
  const products = allProducts.slice(0, TRAVERSAL_CAPS.products);
  const productCapped = allProducts.length > products.length;

  const batchLists = await mapLimit(products, TRAVERSAL_CAPS.concurrency, async (product) => {
    const result = await reader.listBatchesByProduct(product.id);
    if (result.status !== "ok") {
      failures.push({ key: `batches:${product.id}`, message: readErrorMessage(result) });
      return [] as Batch[];
    }
    return result.value;
  });

  const batchById = new Map<string, Batch>();
  for (const batch of batchLists.flat()) {
    batchById.set(batch.id, batch);
  }
  const allBatches = Array.from(batchById.values());
  const batches = allBatches.slice(0, TRAVERSAL_CAPS.batches);
  const batchCapped = allBatches.length > batches.length;

  const recallLists = await mapLimit(batches, TRAVERSAL_CAPS.concurrency, async (batch) => {
    const result = await reader.listRecallsByBatch(batch.id);
    if (result.status !== "ok") {
      failures.push({ key: `recalls:${batch.id}`, message: readErrorMessage(result) });
      return [] as Recall[];
    }
    return result.value;
  });

  const recallById = new Map<string, Recall>();
  for (const recall of recallLists.flat()) {
    recallById.set(recall.recallId, recall);
  }
  const allRecalls = Array.from(recallById.values());
  const recalls = allRecalls.slice(0, TRAVERSAL_CAPS.recalls);
  const recallCapped = allRecalls.length > recalls.length;

  return {
    recalls: recalls.map((recall) => ({ recall, batch: batchById.get(recall.batchId) ?? null })),
    failures,
    report: makeReport(
      !manufacturerCapped && !productCapped && !batchCapped && !recallCapped && failures.length === 0,
      manufacturers.length + products.length + batches.length,
      manufacturerCapped || productCapped || batchCapped || recallCapped,
      failures.length,
      [
        manufacturerCapped ? `only the first ${TRAVERSAL_CAPS.organizations} manufacturers were scanned` : "",
        productCapped ? `only the first ${TRAVERSAL_CAPS.products} products were scanned` : "",
        batchCapped ? `only the first ${TRAVERSAL_CAPS.batches} batches were scanned` : "",
        recallCapped ? `only the first ${TRAVERSAL_CAPS.recalls} recalls are listed` : "",
      ].filter(Boolean),
    ),
  };
}

// ---- Recalls affecting one organization ----

export interface OrgRecalls {
  recalls: RecallWithBatch[];
  inventoryResult: ReadResult<InventoryPosition[]>;
  transfersResult: ReadResult<Transfer[]>;
  affectedBatchIds: string[];
  failures: TraversalFailure[];
  report: TraversalReport;
}

/**
 * Mirrors `recallAffectsOrganization`: a batch affects an organization when its
 * inventory position holds units, or the organization appears on an accepted
 * transfer of the batch.
 */
export async function loadOrgRecalls(reader: MedRelayReader, organizationId: string): Promise<OrgRecalls> {
  const [inventoryResult, transfersResult] = await Promise.all([
    reader.listInventoryByOrganization(organizationId),
    reader.listTransfersByOrganization(organizationId),
  ]);

  const failures: TraversalFailure[] = [];
  if (inventoryResult.status !== "ok") {
    failures.push({ key: "inventory", message: readErrorMessage(inventoryResult) });
  }
  if (transfersResult.status !== "ok") {
    failures.push({ key: "transfers", message: readErrorMessage(transfersResult) });
  }

  const batchIds = new Set<string>();
  if (inventoryResult.status === "ok") {
    for (const position of inventoryResult.value) {
      if (position.available + position.reserved > 0) batchIds.add(position.batchId);
    }
  }
  if (transfersResult.status === "ok") {
    for (const transfer of transfersResult.value) {
      if (transfer.status === "Accepted") batchIds.add(transfer.batchId);
    }
  }

  const affectedBatchIds = Array.from(batchIds).slice(0, TRAVERSAL_CAPS.batches);
  const batchCapped = batchIds.size > affectedBatchIds.length;
  const batchById = new Map<string, Batch>();

  const perBatch = await mapLimit(affectedBatchIds, TRAVERSAL_CAPS.concurrency, async (batchId) => {
    const [batchResult, recallsResult] = await Promise.all([
      reader.getBatch(batchId),
      reader.listRecallsByBatch(batchId),
    ]);
    if (batchResult.status === "ok") batchById.set(batchId, batchResult.value);
    else failures.push({ key: `batch:${batchId}`, message: readErrorMessage(batchResult) });
    if (recallsResult.status !== "ok") {
      failures.push({ key: `recalls:${batchId}`, message: readErrorMessage(recallsResult) });
      return [] as Recall[];
    }
    return recallsResult.value;
  });

  const recallById = new Map<string, Recall>();
  for (const recall of perBatch.flat()) recallById.set(recall.recallId, recall);

  const allRecalls = Array.from(recallById.values());
  const recalls = allRecalls.slice(0, TRAVERSAL_CAPS.recalls);
  const recallCapped = allRecalls.length > recalls.length;

  return {
    recalls: recalls.map((recall) => ({ recall, batch: batchById.get(recall.batchId) ?? null })),
    inventoryResult,
    transfersResult,
    affectedBatchIds,
    failures,
    report: makeReport(
      !batchCapped && !recallCapped && failures.length === 0,
      affectedBatchIds.length,
      batchCapped || recallCapped,
      failures.length,
      [
        batchCapped ? `only the first ${TRAVERSAL_CAPS.batches} held batches were scanned` : "",
        recallCapped ? `only the first ${TRAVERSAL_CAPS.recalls} recalls are listed` : "",
      ].filter(Boolean),
    ),
  };
}

/** Whether a recall is plausibly actionable by this organization, for UI gating. */
export function organizationAppearsInRecall(oversight: { acknowledgements: { organizationId: string }[]; responses: { organizationId: string }[] } | null, organizationId: string): boolean {
  if (!oversight) return false;
  return (
    oversight.acknowledgements.some((record) => record.organizationId === organizationId) ||
    oversight.responses.some((record) => record.organizationId === organizationId)
  );
}
