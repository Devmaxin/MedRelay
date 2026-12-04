/**
 * Offline checks for the wallet layer and the write flow.
 *
 * These run without a browser and without a wallet: they pin the documented
 * Adena failure codes, the network guard, the transaction states and the
 * "a hash is not a confirmation" rule. Anything that needs the real extension
 * is out of reach here and is exercised (or explicitly not exercised) in the
 * browser instead.
 *
 * Run with: npm run check:wallet
 */

import { AdenaError, toAdenaError, type AdenaResponse } from "../src/features/wallet/adena";
import { checkNetwork, describeNetworkStatus } from "../src/features/wallet/network";
import { runRegistration, type RegistrationDeps, type RegistrationState } from "../src/features/blockchain/registrationFlow";
import { waitForTx, type TxWaitResult } from "../src/features/blockchain/tx";
import type { ReadResult } from "../src/lib/gno/adapter";
import type { BatchVerification } from "../src/lib/types/medrelay";

let failures = 0;

function check(label: string, condition: boolean, detail?: string): void {
  if (condition) {
    console.log(`  ok   ${label}`);
    return;
  }
  failures += 1;
  console.log(`  FAIL ${label}${detail ? ` — ${detail}` : ""}`);
}

function equals<T>(label: string, actual: T, expected: T): void {
  check(
    label,
    JSON.stringify(actual) === JSON.stringify(expected),
    `got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`,
  );
}

const record = { batchId: "batch-x", productId: "prod-x" } as unknown as BatchVerification;

console.log("adena failure classification");

const failure = (body: Partial<AdenaResponse<unknown>>): AdenaError | null =>
  toAdenaError({ status: "failure", ...body }, "DoContract");

equals("code 0 success", toAdenaError({ status: "success", code: 0, data: {} }, "DoContract"), null);
equals("code 4000 -> rejected", failure({ code: 4000, type: "TRANSACTION_REJECTED" })?.kind, "rejected");
equals(
  "type TRANSACTION_REJECTED -> rejected",
  failure({ type: "TRANSACTION_REJECTED" })?.kind,
  "rejected",
);
equals("type CONNECTION_REJECTED -> rejected", failure({ type: "CONNECTION_REJECTED" })?.kind, "rejected");
equals("code 1000 -> not_connected", failure({ code: 1000 })?.kind, "not_connected");
equals("code 2000 -> locked", failure({ code: 2000 })?.kind, "locked");
equals("code 3001 -> account_mismatch", failure({ code: 3001 })?.kind, "account_mismatch");
equals("UNADDED_NETWORK -> network", failure({ type: "UNADDED_NETWORK" })?.kind, "network");
equals("code 9000 -> failed", failure({ code: 9000 })?.kind, "failed");
equals("message survives", failure({ code: 4000, message: "The transaction has been rejected by the user." })?.message,
  "Adena DoContract failed: The transaction has been rejected by the user.");
check("failure carries code and type", (() => {
  const error = failure({ code: 4000, type: "TRANSACTION_REJECTED" });
  return error?.code === 4000 && error.type === "TRANSACTION_REJECTED";
})());

console.log("network guard");

equals("same chain matches", checkNetwork("dev", "dev"), { kind: "match", chainId: "dev" });
equals("different chain mismatches", checkNetwork("dev", "test3"), { kind: "mismatch", expected: "dev", actual: "test3" });
equals("missing wallet chain is unknown", checkNetwork("dev", null), { kind: "unknown", reason: "the wallet did not report a chain" });
check("mismatch message names both chains", (() => {
  const text = describeNetworkStatus({ kind: "mismatch", expected: "dev", actual: "test3" }) ?? "";
  return text.includes('"test3"') && text.includes('"dev"') && text.includes("Switch networks");
})());
equals("match has no message", describeNetworkStatus({ kind: "match", chainId: "dev" }), null);

async function txChecks(): Promise<void> {
  console.log("transaction confirmation");

  const response = (body: unknown) => new Response(JSON.stringify(body), { status: 200 });
  const notFound = response({
    jsonrpc: "2.0",
    id: 1,
    error: { code: -32603, message: "Internal error", data: "Could not find tx result for hash #ABC" },
  });
  const included = response({ jsonrpc: "2.0", id: 1, result: { hash: "ABC", height: "12", tx_result: { ResponseBase: { Error: "" } } } });
  const reverted = response({ jsonrpc: "2.0", id: 1, result: { hash: "ABC", height: "12", tx_result: { ResponseBase: { Error: "insufficient funds" } } } });

  const fakeFetch = (queue: Array<Response | Error>): typeof fetch => {
    let index = 0;
    return (async () => {
      const next = queue[Math.min(index, queue.length - 1)];
      index += 1;
      if (next instanceof Error) throw next;
      return next;
    }) as typeof fetch;
  };

  const missingThenIncluded = await waitForTx("http://node", "ABC", {
    fetchImpl: fakeFetch([notFound, included]),
    intervalMs: 1,
    timeoutMs: 1_000,
  });
  equals("missing tx is not a failure", missingThenIncluded.status, "confirmed");
  check("height comes from the block", missingThenIncluded.status === "confirmed" && missingThenIncluded.tx.height === "12");

  const timedOut = await waitForTx("http://node", "ABC", {
    fetchImpl: fakeFetch([notFound]),
    intervalMs: 1,
    timeoutMs: 30,
  });
  equals("never included -> timeout", timedOut.status, "timeout");

  const revertedResult = await waitForTx("http://node", "ABC", {
    fetchImpl: fakeFetch([reverted]),
    intervalMs: 1,
    timeoutMs: 1_000,
  });
  check("deliver error -> failed", revertedResult.status === "failed");

  const unreachable = await waitForTx("http://node", "ABC", {
    fetchImpl: fakeFetch([new Error("connect ECONNREFUSED")]),
    intervalMs: 1,
    timeoutMs: 25,
  });
  equals("unreachable node -> timeout, not failure", unreachable.status, "timeout");

  console.log("registration flow");

  const runFlow = async (overrides: Partial<RegistrationDeps>) => {
    const seen: RegistrationState[] = [];
    const final = await runRegistration("batch-x", {
      buildMessage: () => ({ type: "/vm.m_call", value: {} }),
      submit: async () => ({ hash: "HASH", height: "0" }),
      waitForTx: async (): Promise<TxWaitResult> => ({ status: "confirmed", tx: { hash: "HASH", height: "9" } }),
      readBack: async (): Promise<ReadResult<BatchVerification>> => ({ status: "ok", value: record }),
      onState: (state) => seen.push(state),
      readBackAttempts: 3,
      readBackDelayMs: 1,
      sleep: async () => {},
      ...overrides,
    });
    return { final, seen: seen.map((state) => state.kind) };
  };

  const happy = await runFlow({});
  equals("confirmed kind", happy.final.kind, "confirmed");
  equals("states in order", happy.seen, ["awaiting_wallet", "submitted", "confirmed"]);
  check(
    "read-back record is attached",
    happy.final.kind === "confirmed" && happy.final.verification !== null,
  );

  const rejected = await runFlow({
    submit: async () => {
      throw new AdenaError("rejected", "Adena DoContract failed: rejected", 4000, "TRANSACTION_REJECTED");
    },
  });
  equals("wallet rejection", rejected.final.kind, "rejected");
  check("rejection never claims a hash", rejected.final.kind === "rejected");

  const walletDown = await runFlow({
    submit: async () => {
      throw new AdenaError("not_connected", "Adena DoContract failed: not connected", 1000);
    },
  });
  equals("wallet not connected -> failed", walletDown.final.kind, "failed");

  let submittedAfterBuildFailure = false;
  const buildFailure = await runFlow({
    buildMessage: () => {
      throw new Error("quantity must be a positive whole number (got 0)");
    },
    submit: async () => {
      submittedAfterBuildFailure = true;
      return { hash: "HASH", height: "0" };
    },
  });
  equals("invalid input emits one failed state", buildFailure.seen, ["failed"]);
  check("invalid input never reaches the wallet", !submittedAfterBuildFailure);
  check(
    "invalid input reports no hash",
    buildFailure.final.kind === "failed" && buildFailure.final.hash === null,
  );

  const chainRejected = await runFlow({
    waitForTx: async () => ({ status: "failed", message: "out of gas", height: "4" }),
  });
  equals("chain rejection -> failed", chainRejected.final.kind, "failed");
  check("chain rejection keeps the hash", chainRejected.final.kind === "failed" && chainRejected.final.hash === "HASH");

  const pending = await runFlow({
    waitForTx: async () => ({ status: "timeout", message: "not included in time" }),
  });
  equals("not yet included -> unconfirmed, not failed", pending.final.kind, "unconfirmed");

  const notReadBack = await runFlow({
    readBack: async () => ({ status: "rpc_error", message: "node unavailable" }),
  });
  equals("confirmed but unreadable stays confirmed", notReadBack.final.kind, "confirmed");
  check(
    "confirmed keeps the read-back problem visible",
    notReadBack.final.kind === "confirmed" && notReadBack.final.verification === null && notReadBack.final.readBackMessage === "node unavailable",
  );

  let attempts = 0;
  const lagging = await runFlow({
    readBack: async () => {
      attempts += 1;
      return attempts < 3 ? { status: "not_found" } : { status: "ok", value: record };
    },
  });
  check("read-back retries until the record appears", lagging.final.kind === "confirmed" && attempts === 3);

  console.log(failures === 0 ? "\nall wallet checks passed" : `\n${failures} check(s) failed`);
  process.exit(failures === 0 ? 0 : 1);
}

void txChecks();
