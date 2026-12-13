/**
 * Live check: runs the read adapter against a real Gno node.
 *
 *   npm run check:live                       # against http://127.0.0.1:26657, chain `dev`
 *   GNO_RPC_URL=https://rpc.onyx.testnets.gno.land:443 npm run check:live
 *
 * "not_found" is a valid answer — it means the node replied and the realm has no
 * such record. "rpc_error" or "malformed" is a failure of this adapter.
 */

import { createMedRelayReader, type ReadResult } from "../src/lib/gno/adapter";

const rpcUrl = process.env.GNO_RPC_URL ?? "http://127.0.0.1:26657";
const realmPath = process.env.GNO_REALM_PATH ?? "gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay";

const reader = createMedRelayReader({ rpcUrl, realmPath, timeoutMs: 20_000 });

let failures = 0;

async function report(label: string, promise: Promise<ReadResult<unknown>>): Promise<void> {
  const result = await promise;
  if (result.status === "ok") {
    const preview = JSON.stringify(result.value);
    console.log(`  ok    ${label}: ${preview.length > 220 ? `${preview.slice(0, 220)}…` : preview}`);
    return;
  }
  if (result.status === "not_found") {
    console.log(`  ok    ${label}: not found (the node answered)`);
    return;
  }
  if (result.status === "invalid_input") {
    console.log(`  ok    ${label}: invalid input rejected (${result.message})`);
    return;
  }
  failures += 1;
  console.log(`  FAIL  ${label}: ${result.status} — ${result.message}`);
}

async function main(): Promise<void> {
  console.log(`live adapter check against ${rpcUrl} (${realmPath})\n`);

  // --- Existing 7 reads ---
  await report("GetProduct(prod-amx)", reader.getProduct("prod-amx"));
  await report("GetOrganization(org-mfr)", reader.getOrganization("org-mfr"));
  await report("GetBatch(batch-amx-001)", reader.getBatch("batch-amx-001"));
  await report("GetBatchVerification(batch-amx-001)", reader.getBatchVerification("batch-amx-001"));
  await report("GetBatchVerification(no-such-batch)", reader.getBatchVerification("no-such-batch"));
  await report("GetRecall(recall-001)", reader.getRecall("recall-001"));
  await report("ListRecallsByBatch(batch-amx-001)", reader.listRecallsByBatch("batch-amx-001"));
  await report("ActiveRecallForBatch(batch-amx-001)", reader.activeRecallForBatch("batch-amx-001"));

  // --- 11 new reads ---
  await report("GetRegulator()", reader.getRegulator());
  await report("IsActiveOrganization(org-mfr)", reader.isActiveOrganization("org-mfr"));
  await report("ListOrganizations()", reader.listOrganizations());
  await report("ListProductsByManufacturer(org-mfr)", reader.listProductsByManufacturer("org-mfr"));
  await report("ListBatchesByProduct(prod-amx)", reader.listBatchesByProduct("prod-amx"));
  await report("GetInventory(org-mfr,batch-amx-001)", reader.getInventory("org-mfr", "batch-amx-001"));
  await report("ListInventoryByOrganization(org-mfr)", reader.listInventoryByOrganization("org-mfr"));
  await report("GetTransfer(transfer-001)", reader.getTransfer("transfer-001"));
  await report("ListTransfersByOrganization(org-mfr)", reader.listTransfersByOrganization("org-mfr"));
  await report("ListTransferAudit(transfer-001)", reader.listTransferAudit("transfer-001"));
  await report("GetRecallOversight(recall-001)", reader.getRecallOversight("recall-001"));

  // Not-found checks for new reads
  await report("GetInventory(no-org,no-batch)", reader.getInventory("no-org", "no-batch"));
  await report("GetTransfer(no-transfer)", reader.getTransfer("no-transfer"));
  await report("GetRecallOversight(no-recall)", reader.getRecallOversight("no-recall"));
  await report("IsActiveOrganization(no-org)", reader.isActiveOrganization("no-org"));

  // Invalid input classification
  await report("GetProduct(oversized-id)", reader.getProduct("x".repeat(65)));
  await report("GetOrganization(empty-id)", reader.getOrganization(""));
  await report("GetBatch(control-char-id)", reader.getBatch("id\x00"));

  // Set GNO_EXPECT_BATCH after registering a batch to require a populated record.
  const expectedBatch = process.env.GNO_EXPECT_BATCH?.trim();
  if (expectedBatch) {
    const result = await reader.getBatchVerification(expectedBatch);
    if (result.status !== "ok") {
      failures += 1;
      console.log(`  FAIL  GetBatchVerification(${expectedBatch}): expected a record, got ${result.status}`);
    } else {
      const record = result.value;
      console.log(`  ok    GetBatchVerification(${expectedBatch}) decoded: ${JSON.stringify(record)}`);
      if (record.productName === "" || record.manufacturerName === "") {
        failures += 1;
        console.log("  FAIL  record is missing product or manufacturer names");
      }
      if (record.initialQuantity <= 0) {
        failures += 1;
        console.log(`  FAIL  record has quantity ${record.initialQuantity}`);
      }
      for (const field of [record.manufactureDate, record.expiryDate]) {
        if (field === null || !/T00:00:00\.000Z$/.test(field)) {
          failures += 1;
          console.log(`  FAIL  date ${String(field)} is not a UTC calendar midnight`);
        }
      }
    }
  }

  // An unreachable node must report as rpc_error, not as "not found".
  const offline = createMedRelayReader({ rpcUrl: "http://127.0.0.1:1", realmPath, timeoutMs: 2_000 });
  const offlineResult = await offline.getProduct("prod-amx");
  if (offlineResult.status === "rpc_error") {
    console.log("  ok    unreachable node maps to rpc_error");
  } else {
    failures += 1;
    console.log(`  FAIL  unreachable node returned ${offlineResult.status}`);
  }

  console.log(failures === 0 ? "\nall live checks passed" : `\n${failures} live check(s) failed`);
  process.exit(failures === 0 ? 0 : 1);
}

void main();