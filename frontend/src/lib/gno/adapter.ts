/**
 * Read adapter for the MedRelay realm.
 *
 * This is the only place the frontend talks to the chain. It wraps the realm's
 * *public, non-crossing* read functions — the ones an anonymous caller can run
 * on any node.
 *
 * The complete public read surface (18 reads):
 *
 *   GetRegulator, GetOrganization, IsActiveOrganization, ListOrganizations,
 *   GetProduct, GetBatch, ListProductsByManufacturer, ListBatchesByProduct,
 *   GetBatchVerification, GetInventory, ListInventoryByOrganization,
 *   GetTransfer, ListTransfersByOrganization, ListTransferAudit,
 *   GetRecall, ListRecallsByBatch, ActiveRecallForBatch, GetRecallOversight
 *
 * Every call returns a discriminated `ReadResult` rather than throwing, so
 * "not found", "the node failed" and "the payload did not decode" stay distinct
 * all the way to the UI.
 */

import {
  decodeAddress,
  decodeAuditRecord,
  decodeBatch,
  decodeBatchVerification,
  decodeInventoryPosition,
  decodeOrganization,
  decodeProduct,
  decodeRecall,
  decodeRecallAcknowledgement,
  decodeRecallOversight,
  decodeRecallResponse,
  decodeTransfer,
} from "./codec";
import { GnoDecodeError, GnoMalformedResponseError, GnoRpcError, GnoValidationError } from "./errors";
import { queryEvalJson } from "./client";
import { readBool, readSlice, type AminoTypedValue } from "./typedvalue";
import type {
  AuditRecord,
  Batch,
  BatchVerification,
  InventoryPosition,
  Organization,
  Product,
  Recall,
  RecallAcknowledgement,
  RecallOversight,
  RecallResponse,
  Transfer,
} from "../types/medrelay";

export type ReadResult<T> =
  | { status: "ok"; value: T }
  | { status: "not_found" }
  | { status: "rpc_error"; message: string; log?: string }
  | { status: "malformed"; message: string }
  | { status: "invalid_input"; message: string };

export interface MedRelayReader {
  getRegulator(): Promise<ReadResult<string>>;
  getOrganization(organizationId: string): Promise<ReadResult<Organization>>;
  isActiveOrganization(organizationId: string): Promise<ReadResult<boolean>>;
  listOrganizations(): Promise<ReadResult<Organization[]>>;
  getProduct(productId: string): Promise<ReadResult<Product>>;
  getBatch(batchId: string): Promise<ReadResult<Batch>>;
  listProductsByManufacturer(manufacturerId: string): Promise<ReadResult<Product[]>>;
  listBatchesByProduct(productId: string): Promise<ReadResult<Batch[]>>;
  getBatchVerification(batchId: string): Promise<ReadResult<BatchVerification>>;
  getInventory(orgId: string, batchId: string): Promise<ReadResult<InventoryPosition>>;
  listInventoryByOrganization(orgId: string): Promise<ReadResult<InventoryPosition[]>>;
  getTransfer(transferId: string): Promise<ReadResult<Transfer>>;
  listTransfersByOrganization(orgId: string): Promise<ReadResult<Transfer[]>>;
  listTransferAudit(transferId: string): Promise<ReadResult<AuditRecord[]>>;
  getRecall(recallId: string): Promise<ReadResult<Recall>>;
  listRecallsByBatch(batchId: string): Promise<ReadResult<Recall[]>>;
  activeRecallForBatch(batchId: string): Promise<ReadResult<Recall>>;
  getRecallOversight(recallId: string): Promise<ReadResult<RecallOversight>>;
}

export interface MedRelayReaderOptions {
  rpcUrl: string;
  /** Realm package path, e.g. `gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay`. */
  realmPath: string;
  timeoutMs?: number;
  fetchImpl?: typeof fetch;
}

/** Realm IDs are `validID`-checked server side: bounded, non-empty, no newlines. */
function assertRealmId(value: string, label: string): string {
  const trimmed = value.trim();
  if (trimmed.length === 0) throw new GnoValidationError(`${label} must not be empty`);
  if (trimmed.length > 64) throw new GnoValidationError(`${label} must be at most 64 characters`);
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) throw new GnoValidationError(`${label} contains control characters`);
  return trimmed;
}

/**
 * Renders a Gno string literal. JSON string escaping is a subset of Go's
 * double-quoted escaping here, so a quoted value cannot terminate the literal
 * and inject an expression.
 */
function gnoStringLiteral(value: string): string {
  return JSON.stringify(value);
}

function extractResults(payload: unknown): AminoTypedValue[] {
  if (typeof payload !== "object" || payload === null) {
    throw new GnoMalformedResponseError("vm/qeval_json payload is not an object");
  }
  const results = (payload as { results?: unknown }).results;
  if (!Array.isArray(results)) {
    throw new GnoMalformedResponseError("vm/qeval_json payload has no results array");
  }
  return results as AminoTypedValue[];
}

export function createMedRelayReader(options: MedRelayReaderOptions): MedRelayReader {
  const { rpcUrl, realmPath, timeoutMs, fetchImpl } = options;

  async function evaluate(expression: string, expected: number): Promise<AminoTypedValue[]> {
    const payload = await queryEvalJson({ rpcUrl, path: "vm/qeval_json", data: expression, timeoutMs, fetchImpl });
    const results = extractResults(payload);
    if (results.length !== expected) {
      throw new GnoMalformedResponseError(
        `expected ${expected} result(s) from ${expression}, got ${results.length}`,
      );
    }
    return results;
  }

  async function run<T>(operation: () => Promise<ReadResult<T>>): Promise<ReadResult<T>> {
    try {
      return await operation();
    } catch (error) {
      if (error instanceof GnoRpcError) {
        return { status: "rpc_error", message: error.message, log: error.log };
      }
      if (error instanceof GnoMalformedResponseError || error instanceof GnoDecodeError) {
        return { status: "malformed", message: error.message };
      }
      if (error instanceof GnoValidationError) {
        return { status: "invalid_input", message: error.message };
      }
      return { status: "rpc_error", message: error instanceof Error ? error.message : String(error) };
    }
  }

  /** Realm reads shaped `(T, bool)` — the bool is the found flag. */
  async function readOne<T>(
    fn: string,
    id: string,
    label: string,
    decode: (value: AminoTypedValue) => T,
  ): Promise<ReadResult<T>> {
    return run(async (): Promise<ReadResult<T>> => {
      const expression = `${realmPath}.${fn}(${gnoStringLiteral(assertRealmId(id, label))})`;
      const [value, found] = await evaluate(expression, 2);
      if (!readBool(found)) return { status: "not_found" };
      return { status: "ok", value: decode(value) };
    });
  }

  /** Realm reads shaped `(T, bool)` with two string arguments. */
  async function readOneTwoArgs<T>(
    fn: string,
    id1: string,
    id2: string,
    label1: string,
    label2: string,
    decode: (value: AminoTypedValue) => T,
  ): Promise<ReadResult<T>> {
    return run(async (): Promise<ReadResult<T>> => {
      const expression = `${realmPath}.${fn}(${gnoStringLiteral(assertRealmId(id1, label1))}, ${gnoStringLiteral(assertRealmId(id2, label2))})`;
      const [value, found] = await evaluate(expression, 2);
      if (!readBool(found)) return { status: "not_found" };
      return { status: "ok", value: decode(value) };
    });
  }

  /** Scalar reads returning a single value (no found flag). */
  async function readScalar<T>(
    fn: string,
    decode: (value: AminoTypedValue) => T,
  ): Promise<ReadResult<T>> {
    return run(async (): Promise<ReadResult<T>> => {
      const expression = `${realmPath}.${fn}()`;
      const [value] = await evaluate(expression, 1);
      return { status: "ok", value: decode(value) };
    });
  }

  /** List reads returning a slice. */
  async function readList<T>(
    fn: string,
    arg: string,
    label: string,
    decode: (value: AminoTypedValue) => T,
  ): Promise<ReadResult<T[]>> {
    return run(async (): Promise<ReadResult<T[]>> => {
      const expression = `${realmPath}.${fn}(${gnoStringLiteral(assertRealmId(arg, label))})`;
      const [slice] = await evaluate(expression, 1);
      return { status: "ok", value: readSlice(slice, `${fn} result`).map(decode) };
    });
  }

  /** List reads with no arguments. */
  async function readListNoArgs<T>(
    fn: string,
    decode: (value: AminoTypedValue) => T,
  ): Promise<ReadResult<T[]>> {
    return run(async (): Promise<ReadResult<T[]>> => {
      const expression = `${realmPath}.${fn}()`;
      const [slice] = await evaluate(expression, 1);
      return { status: "ok", value: readSlice(slice, `${fn} result`).map(decode) };
    });
  }

  return {
    // Scalar read
    getRegulator: () => readScalar("GetRegulator", decodeAddress),

    // Single-argument (T, bool) reads
    getOrganization: (organizationId) =>
      readOne("GetOrganization", organizationId, "organization ID", decodeOrganization),

    isActiveOrganization: (organizationId) =>
      run(async () => {
        const expression = `${realmPath}.IsActiveOrganization(${gnoStringLiteral(assertRealmId(organizationId, "organization ID"))})`;
        const [value] = await evaluate(expression, 1);
        return { status: "ok", value: readBool(value) };
      }),

    getProduct: (productId) => readOne("GetProduct", productId, "product ID", decodeProduct),

    getBatch: (batchId) => readOne("GetBatch", batchId, "batch ID", decodeBatch),

    getBatchVerification: (batchId) =>
      readOne("GetBatchVerification", batchId, "batch ID", decodeBatchVerification),

    getRecall: (recallId) => readOne("GetRecall", recallId, "recall ID", decodeRecall),

    activeRecallForBatch: (batchId) => readOne("ActiveRecallForBatch", batchId, "batch ID", decodeRecall),

    getRecallOversight: (recallId) => readOne("GetRecallOversight", recallId, "recall ID", decodeRecallOversight),

    getInventory: (orgId, batchId) =>
      readOneTwoArgs("GetInventory", orgId, batchId, "organization ID", "batch ID", decodeInventoryPosition),

    getTransfer: (transferId) => readOne("GetTransfer", transferId, "transfer ID", decodeTransfer),

    // List reads with one argument
    listProductsByManufacturer: (manufacturerId) =>
      readList("ListProductsByManufacturer", manufacturerId, "manufacturer ID", decodeProduct),

    listBatchesByProduct: (productId) =>
      readList("ListBatchesByProduct", productId, "product ID", decodeBatch),

    listInventoryByOrganization: (orgId) =>
      readList("ListInventoryByOrganization", orgId, "organization ID", decodeInventoryPosition),

    listTransfersByOrganization: (orgId) =>
      readList("ListTransfersByOrganization", orgId, "organization ID", decodeTransfer),

    listRecallsByBatch: (batchId) =>
      readList("ListRecallsByBatch", batchId, "batch ID", decodeRecall),

    listTransferAudit: (transferId) =>
      readList("ListTransferAudit", transferId, "transfer ID", decodeAuditRecord),

    // List reads with no arguments
    listOrganizations: () => readListNoArgs("ListOrganizations", decodeOrganization),
  };
}