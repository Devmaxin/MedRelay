/**
 * Read adapter for the MedRelay realm.
 *
 * This is the only place the frontend talks to the chain. It wraps the realm's
 * *public, non-crossing* read functions — the ones an anonymous caller can run
 * on any node:
 *
 *   GetBatchVerification, GetBatch, GetProduct, GetOrganization,
 *   GetRecall, ListRecallsByBatch, ActiveRecallForBatch
 *
 * Deliberately not wrapped: `ListRecallAcknowledgements`, `ListRecallResponses`
 * and `ListRecallAudit`. Those are crossing functions gated by `assertRegulator`
 * in the realm; they cannot be served to an anonymous reader, and no attempt is
 * made to reach them from the public UI.
 *
 * Every call returns a discriminated `ReadResult` rather than throwing, so
 * "not found", "the node failed" and "the payload did not decode" stay distinct
 * all the way to the UI.
 */

import { decodeBatch, decodeBatchVerification, decodeOrganization, decodeProduct, decodeRecall } from "./codec";
import { GnoDecodeError, GnoMalformedResponseError, GnoRpcError } from "./errors";
import { queryEvalJson } from "./client";
import { readBool, readSlice, type AminoTypedValue } from "./typedvalue";
import type { Batch, BatchVerification, Organization, Product, Recall } from "../types/medrelay";

export type ReadResult<T> =
  | { status: "ok"; value: T }
  | { status: "not_found" }
  | { status: "rpc_error"; message: string; log?: string }
  | { status: "malformed"; message: string };

export interface MedRelayReader {
  getBatchVerification(batchId: string): Promise<ReadResult<BatchVerification>>;
  getBatch(batchId: string): Promise<ReadResult<Batch>>;
  getProduct(productId: string): Promise<ReadResult<Product>>;
  getOrganization(organizationId: string): Promise<ReadResult<Organization>>;
  getRecall(recallId: string): Promise<ReadResult<Recall>>;
  listRecallsByBatch(batchId: string): Promise<ReadResult<Recall[]>>;
  activeRecallForBatch(batchId: string): Promise<ReadResult<Recall>>;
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
  if (trimmed.length === 0) throw new Error(`${label} must not be empty`);
  if (trimmed.length > 64) throw new Error(`${label} must be at most 64 characters`);
  if (/[\u0000-\u001f\u007f]/.test(trimmed)) throw new Error(`${label} contains control characters`);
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

  return {
    getBatchVerification: (batchId) =>
      readOne("GetBatchVerification", batchId, "batch ID", decodeBatchVerification),

    getBatch: (batchId) => readOne("GetBatch", batchId, "batch ID", decodeBatch),

    getProduct: (productId) => readOne("GetProduct", productId, "product ID", decodeProduct),

    getOrganization: (organizationId) =>
      readOne("GetOrganization", organizationId, "organization ID", decodeOrganization),

    getRecall: (recallId) => readOne("GetRecall", recallId, "recall ID", decodeRecall),

    activeRecallForBatch: (batchId) => readOne("ActiveRecallForBatch", batchId, "batch ID", decodeRecall),

    listRecallsByBatch: (batchId) =>
      run(async () => {
        const arg = assertRealmId(batchId, "batch ID");
        const expression = `${realmPath}.ListRecallsByBatch(${gnoStringLiteral(arg)})`;
        const [slice] = await evaluate(expression, 1);
        return { status: "ok", value: readSlice(slice, "ListRecallsByBatch result").map(decodeRecall) };
      }),
  };
}
