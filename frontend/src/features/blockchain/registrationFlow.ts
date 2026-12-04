/**
 * The RegisterBatch write flow, separated from React so it can be tested
 * without a browser or a wallet.
 *
 * The order is fixed by what each step actually proves:
 *
 *   build message  → nothing has been sent yet
 *   submit         → the wallet asked the user, then broadcast; a hash comes back
 *   wait           → the node either includes the transaction in a block or not
 *   read back      → GetBatchVerification returns the record the realm wrote
 *
 * A hash on its own is proof of nothing: Adena's own docs say
 * `TRANSACTION_BROADCAST_SUCCESS` only means the transaction reached the mempool.
 * `confirmed` is therefore set only after the node reports a block, and the
 * record is shown separately from that verdict.
 */

import type { ReadResult } from "@/lib/gno/adapter";
import type { BatchVerification } from "@/lib/types/medrelay";
import type { AdenaContractMessage } from "@/features/wallet/adena";
import { AdenaError } from "@/features/wallet/adena";
import type { TxWaitResult } from "./tx";

export type RegistrationState =
  | { kind: "idle" }
  | { kind: "awaiting_wallet" }
  | { kind: "submitted"; hash: string; height: string }
  | {
      kind: "confirmed";
      hash: string;
      height: string;
      /** The record read back from the realm, or null when it could not be read yet. */
      verification: BatchVerification | null;
      readBackMessage: string | null;
    }
  | { kind: "rejected"; message: string }
  | { kind: "failed"; message: string; hash: string | null }
  /** Broadcast, never included in a block within the wait window. Not a failure. */
  | { kind: "unconfirmed"; hash: string; message: string };

export interface RegistrationDeps {
  buildMessage: () => AdenaContractMessage;
  submit: (messages: AdenaContractMessage[]) => Promise<{ hash: string; height: string }>;
  waitForTx: (hash: string) => Promise<TxWaitResult>;
  readBack: (batchId: string) => Promise<ReadResult<BatchVerification>>;
  onState: (state: RegistrationState) => void;
  /** How many times the read-back is retried; the node may lag the wallet. */
  readBackAttempts?: number;
  readBackDelayMs?: number;
  sleep?: (ms: number) => Promise<void>;
}

const defaultSleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export async function runRegistration(batchId: string, deps: RegistrationDeps): Promise<RegistrationState> {
  const {
    buildMessage,
    submit,
    waitForTx,
    readBack,
    onState,
    readBackAttempts = 8,
    readBackDelayMs = 1_500,
    sleep = defaultSleep,
  } = deps;

  const emit = (state: RegistrationState): RegistrationState => {
    onState(state);
    return state;
  };

  let messages: AdenaContractMessage[];
  try {
    messages = [buildMessage()];
  } catch (error) {
    return emit({ kind: "failed", message: messageOf(error), hash: null });
  }

  emit({ kind: "awaiting_wallet" });

  let submitted: { hash: string; height: string };
  try {
    submitted = await submit(messages);
  } catch (error) {
    const message = messageOf(error);
    if (error instanceof AdenaError && error.kind === "rejected") return emit({ kind: "rejected", message });
    return emit({ kind: "failed", message, hash: null });
  }

  emit({ kind: "submitted", hash: submitted.hash, height: submitted.height });

  let outcome: TxWaitResult;
  try {
    outcome = await waitForTx(submitted.hash);
  } catch (error) {
    // A node that cannot be reached leaves the transaction's fate unknown; it
    // must not be reported as a failure of the transaction itself.
    return emit({ kind: "unconfirmed", hash: submitted.hash, message: messageOf(error) });
  }

  if (outcome.status === "failed") {
    return emit({ kind: "failed", message: outcome.message, hash: submitted.hash });
  }
  if (outcome.status === "timeout") {
    return emit({ kind: "unconfirmed", hash: submitted.hash, message: outcome.message });
  }

  let lastMessage: string | null = null;
  for (let attempt = 0; attempt < readBackAttempts; attempt += 1) {
    if (attempt > 0) await sleep(readBackDelayMs);
    const result = await readBack(batchId);
    if (result.status === "ok") {
      return emit({
        kind: "confirmed",
        hash: submitted.hash,
        height: outcome.tx.height,
        verification: result.value,
        readBackMessage: null,
      });
    }
    lastMessage =
      result.status === "not_found"
        ? "the transaction is in a block, but the realm does not return the batch yet"
        : result.message;
  }

  return emit({
    kind: "confirmed",
    hash: submitted.hash,
    height: outcome.tx.height,
    verification: null,
    readBackMessage: lastMessage,
  });
}
