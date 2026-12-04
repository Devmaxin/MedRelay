/**
 * Minimal JSON-RPC client for the Gno node.
 *
 * Reads use `abci_query` with `path: "vm/qeval_json"`, which evaluates an
 * expression against a realm and returns its values as Amino TypedValues. The
 * request `data` field is base64 of the expression; the response `Data` is
 * base64 of a JSON document `{"results": [...]}`.
 *
 * Failure handling matters here: a failed evaluation still returns HTTP 200,
 * with the reason in `result.response.ResponseBase.Error` and a node log in
 * `.Log`. Checking only the HTTP status would read as "success, no data".
 */

import { GnoMalformedResponseError, GnoRpcError } from "./errors";

let requestId = 0;

export interface AbciQueryParams {
  rpcUrl: string;
  path: string;
  /** Raw (unencoded) query payload; base64-encoded on the way out. */
  data: string;
  timeoutMs?: number;
  signal?: AbortSignal;
  fetchImpl?: typeof fetch;
}

interface JsonRpcEnvelope {
  result?: {
    response?: {
      ResponseBase?: {
        Error?: string | null;
        Log?: string | null;
        Data?: string | null;
        Height?: string;
      };
    };
  };
  error?: { code?: number; message?: string; data?: string };
}

function toBase64(input: string): string {
  const bytes = new TextEncoder().encode(input);
  let binary = "";
  for (const byte of bytes) binary += String.fromCharCode(byte);
  return btoa(binary);
}

function fromBase64(input: string): string {
  const binary = atob(input);
  const bytes = new Uint8Array(binary.length);
  for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
  return new TextDecoder().decode(bytes);
}

/** Runs an `abci_query` and returns the node's decoded payload as UTF-8 text. */
export async function abciQuery({
  rpcUrl,
  path,
  data,
  timeoutMs = 15_000,
  signal,
  fetchImpl = fetch,
}: AbciQueryParams): Promise<string> {
  const body = JSON.stringify({
    jsonrpc: "2.0",
    id: (requestId += 1),
    method: "abci_query",
    params: { path, data: toBase64(data) },
  });

  const timeoutSignal = AbortSignal.timeout(timeoutMs);
  const combinedSignal = signal ? AbortSignal.any([signal, timeoutSignal]) : timeoutSignal;

  let response: Response;
  try {
    response = await fetchImpl(`${rpcUrl.replace(/\/+$/, "")}/`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body,
      signal: combinedSignal,
      cache: "no-store",
    });
  } catch (error) {
    const reason = error instanceof Error ? error.message : String(error);
    throw new GnoRpcError(`could not reach Gno RPC at ${rpcUrl}: ${reason}`);
  }

  if (!response.ok) {
    throw new GnoRpcError(`Gno RPC returned HTTP ${response.status} ${response.statusText}`);
  }

  let envelope: JsonRpcEnvelope;
  try {
    envelope = (await response.json()) as JsonRpcEnvelope;
  } catch {
    throw new GnoMalformedResponseError("Gno RPC response was not valid JSON");
  }

  if (envelope.error) {
    throw new GnoRpcError(envelope.error.message ?? "Gno RPC error", { code: envelope.error.code });
  }

  const base = envelope.result?.response?.ResponseBase;
  if (!base) {
    throw new GnoMalformedResponseError("Gno RPC response is missing result.response.ResponseBase");
  }

  if (typeof base.Error === "string" && base.Error.length > 0) {
    throw new GnoRpcError(base.Error, { log: base.Log ?? undefined });
  }

  if (typeof base.Data !== "string" || base.Data.length === 0) {
    throw new GnoMalformedResponseError("Gno RPC returned an empty payload");
  }

  return fromBase64(base.Data);
}

/** Evaluates a Gno expression and returns its decoded `{"results": [...]}` body. */
export async function queryEvalJson(params: AbciQueryParams): Promise<unknown> {
  const text = await abciQuery({ ...params, path: "vm/qeval_json" });
  try {
    return JSON.parse(text) as unknown;
  } catch {
    throw new GnoMalformedResponseError("vm/qeval_json payload was not valid JSON");
  }
}
