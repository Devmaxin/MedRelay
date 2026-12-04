/**
 * Transaction lookup and confirmation.
 *
 * The Gno JSON-RPC API is request/response only — there is no `tx_search`, no
 * `subscribe` and no `block_search` — so confirmation is polled through `tx`.
 *
 * Shapes verified against a local node:
 *   request : { method: "tx", params: { hash: "<base64 of the raw hash>" } }
 *   found   : result.height, result.tx_result.ResponseBase.{Error, Data, Events}
 *   missing : JSON-RPC error -32603, data "Could not find tx result for hash #<hex>"
 *             which while polling means "not in a block yet", not "failed".
 */

export interface TxEvents {
  readonly Error: string | null;
  readonly Data?: string | null;
  readonly Events?: readonly unknown[];
}

export interface TxRecord {
  hash: string;
  height: string;
}

export type TxWaitResult =
  | { status: "confirmed"; tx: TxRecord }
  | { status: "failed"; message: string; height: string }
  | { status: "timeout"; message: string };

interface TxEnvelope {
  result?: {
    hash?: string;
    height?: string;
    index?: number;
    tx_result?: { ResponseBase?: TxEvents };
  };
  error?: { code?: number; message?: string; data?: string };
}

function isNotFound(envelope: TxEnvelope): boolean {
  const data = envelope.error?.data ?? "";
  return envelope.error?.code === -32603 && data.startsWith("Could not find tx result");
}

async function fetchTx(rpcUrl: string, hashBase64: string, fetchImpl: typeof fetch): Promise<TxEnvelope> {
  const response = await fetchImpl(`${rpcUrl.replace(/\/+$/, "")}/`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tx", params: { hash: hashBase64 } }),
    cache: "no-store",
  });
  if (!response.ok) throw new Error(`Gno RPC returned HTTP ${response.status} while looking up the transaction`);
  return (await response.json()) as TxEnvelope;
}

/**
 * Polls until the transaction is included in a block.
 *
 * `hash` is the base64 hash exactly as the wallet returned it; Adena already
 * reports it in that form.
 */
export async function waitForTx(
  rpcUrl: string,
  hash: string,
  options: { fetchImpl?: typeof fetch; timeoutMs?: number; intervalMs?: number } = {},
): Promise<TxWaitResult> {
  const { fetchImpl = fetch, timeoutMs = 60_000, intervalMs = 1_500 } = options;
  const deadline = Date.now() + timeoutMs;

  for (;;) {
    let envelope: TxEnvelope | null = null;
    try {
      envelope = await fetchTx(rpcUrl, hash, fetchImpl);
    } catch (error) {
      if (Date.now() > deadline) {
        return { status: "timeout", message: error instanceof Error ? error.message : String(error) };
      }
    }

    if (envelope && !isNotFound(envelope)) {
      if (envelope.error) {
        return { status: "failed", message: envelope.error.data ?? envelope.error.message ?? "transaction failed", height: "0" };
      }
      const height = envelope.result?.height ?? "0";
      const base = envelope.result?.tx_result?.ResponseBase;
      if (base && typeof base.Error === "string" && base.Error.length > 0) {
        return { status: "failed", message: base.Error, height };
      }
      return { status: "confirmed", tx: { hash, height } };
    }

    if (Date.now() > deadline) {
      return { status: "timeout", message: `transaction ${hash} was not included in a block in time` };
    }
    await new Promise((resolve) => setTimeout(resolve, intervalMs));
  }
}
