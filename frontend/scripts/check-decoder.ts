/**
 * Offline checks for the read adapter: wire fixtures in, domain values out.
 *
 * Run with: npm run check:decoder
 */

import { decodeBatch, decodeBatchVerification, decodeOrganization, decodeProduct, decodeRecall } from "../src/lib/gno/codec";
import { GnoDecodeError } from "../src/lib/gno/errors";
import { createMedRelayReader } from "../src/lib/gno/adapter";
import { readBool } from "../src/lib/gno/typedvalue";
import { buildRegisterBatchMessage } from "../src/features/blockchain/batchRegistration";
import { qevalJsonPayload, gnoBool, gnoSlice, gnoStruct, gnoString } from "./fixtures/wire";
import * as fixtures from "./fixtures/medrelay";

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
  check(label, JSON.stringify(actual) === JSON.stringify(expected), `got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
}

console.log("decoders");

const organization = decodeOrganization(fixtures.organization);
equals("organization.id", organization.id, "org-mfr");
equals("organization.type", organization.type, "Manufacturer");
equals("organization.status", organization.status, "Active");
equals("organization.wallet", organization.wallet, "g1pv2jjdlz9cast4u9d4e55j0c6ekyzelaa32nyt");
equals("organization.registeredAt", organization.registeredAt, "2026-11-27T22:16:23.000Z");

const product = decodeProduct(fixtures.product);
equals("product.name", product.name, "Amoxicillin 500mg");
equals("product.registeredAt", product.registeredAt, "2026-11-27T22:16:45.000Z");

const batch = decodeBatch(fixtures.batch);
equals("batch.initialQuantity", batch.initialQuantity, 1000);
equals("batch.recalled", batch.recalled, false);
equals("batch.manufactureDate", batch.manufactureDate, "2026-01-15T00:00:00.000Z");
equals("batch.expiryDate", batch.expiryDate, "2027-01-15T00:00:00.000Z");

const recall = decodeRecall(fixtures.recall);
equals("recall.severity", recall.severity, "High");
equals("recall.clearedAt", recall.clearedAt, null);

const verification = decodeBatchVerification(fixtures.batchVerification);
equals("verification.productName", verification.productName, "Amoxicillin 500mg");
equals("verification.manufacturerName", verification.manufacturerName, "Acme Pharma");
equals("verification.initialQuantity", verification.initialQuantity, 1000);
equals("verification.recalled", verification.recalled, true);
equals("verification.expired", verification.expired, false);
equals("verification.activeRecallId", verification.activeRecallId, "recall-001");
equals("verification.recallHistory.length", verification.recallHistory.length, 1);
equals("verification.recallHistory[0].recallId", verification.recallHistory[0]?.recallId, "recall-001");

const clean = decodeBatchVerification(fixtures.batchVerificationNoRecall);
equals("clean.expired", clean.expired, true);
equals("clean.recalled", clean.recalled, false);
equals("clean.recallHistory", clean.recallHistory, []);

// Captured from a live node: the bool slot of a struct field carries uninitialised
// upper bytes, so only the low byte is the value.
const paddedBool = (low: number) => ({
  T: { "@type": "/gno.PrimitiveType", value: "4" },
  N: Buffer.from([low, 0x10, 0x9c, 0xe2, 0x0e, 0, 0, 0]).toString("base64"),
});
check("padded false bool decodes false", readBool(paddedBool(0)) === false);
check("padded true bool decodes true", readBool(paddedBool(1)) === true);
check("absent bool decodes false", readBool({ T: { "@type": "/gno.PrimitiveType", value: "4" } }) === false);

console.log("guards");
try {
  decodeOrganization(gnoStruct("gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay.Organization", [gnoString("only-one-field")]));
  check("truncated struct is rejected", false, "no error thrown");
} catch (error) {
  check("truncated struct is rejected", error instanceof GnoDecodeError, String(error));
}

console.log("adapter (stubbed transport)");

/** A fetch stub that answers from fixtures, mirroring the node's envelope. */
function stubFetch(routes: Record<string, unknown[]>): typeof fetch {
  return (async (_input: RequestInfo | URL, init?: RequestInit) => {
    const body = JSON.parse(String(init?.body ?? "{}")) as { params?: { data?: string } };
    const expression = Buffer.from(body.params?.data ?? "", "base64").toString("utf8");
    const key = Object.keys(routes).find((candidate) => expression.includes(candidate));
    if (!key) {
      return new Response(JSON.stringify({ jsonrpc: "2.0", id: 1, error: { code: -32603, message: "unexpected query", data: expression } }), { status: 200 });
    }
    const payload = qevalJsonPayload(routes[key]);
    return new Response(
      JSON.stringify({
        jsonrpc: "2.0",
        id: 1,
        result: { response: { ResponseBase: { Error: null, Log: "", Data: Buffer.from(payload, "utf8").toString("base64") } } },
      }),
      { status: 200 },
    );
  }) as typeof fetch;
}

const reader = createMedRelayReader({
  rpcUrl: "http://stub.invalid",
  realmPath: "gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay",
  fetchImpl: stubFetch({
    "GetBatchVerification(": [fixtures.batchVerification, gnoBool(true)],
    "ListRecallsByBatch(": [gnoSlice("gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay.Recall", [fixtures.recall])],
    "ActiveRecallForBatch(": [fixtures.recall, gnoBool(true)],
    "GetBatch(": [fixtures.batch, gnoBool(false)],
    "GetProduct(": [fixtures.product, gnoBool(true)],
  }),
});

async function adapterChecks(): Promise<void> {
  const found = await reader.getBatchVerification("batch-amx-001");
  equals("reader.getBatchVerification status", found.status, "ok");
  check(
    "reader.getBatchVerification value",
    found.status === "ok" && found.value.recallHistory.length === 1,
  );

  const list = await reader.listRecallsByBatch("batch-amx-001");
  equals("reader.listRecallsByBatch length", list.status === "ok" ? list.value.length : -1, 1);

  const active = await reader.activeRecallForBatch("batch-amx-001");
  equals("reader.activeRecallForBatch status", active.status, "ok");

  const missing = await reader.getBatch("unknown-batch");
  equals("reader.getBatch not-found maps to not_found", missing.status, "not_found");

  const badQuery = await reader.getOrganization("org-mfr");
  equals("unknown expression surfaces as rpc_error", badQuery.status, "rpc_error");

  const oversize = await reader.getProduct("x".repeat(65));
  equals("oversized ID is rejected", oversize.status, "rpc_error");

  console.log("batch registration message");
  const message = buildRegisterBatchMessage({
    caller: "g1pv2jjdlz9cast4u9d4e55j0c6ekyzelaa32nyt",
    realmPath: "gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay",
    batchId: "batch-amx-001",
    productId: "prod-amx",
    lotNumber: "LOT-A1",
    manufactureDate: "2024-02-29",
    expiryDate: "2028-02-29",
    quantity: 1000,
  });
  const args = message.value.args as string[];
  equals("message type", message.type, "/vm.m_call");
  equals("message func", message.value.func, "RegisterBatch");
  equals("calendar dates reach the realm unchanged", args.slice(3, 5), ["2024-02-29", "2028-02-29"]);
  equals("quantity is a decimal string", args[5], "1000");

  const rejected = [
    ["2025-02-29", "2028-02-29", 1000, "29 February in a common year"],
    ["2024-02-30", "2028-02-29", 1000, "30 February"],
    ["2024-13-01", "2028-02-29", 1000, "month 13"],
    ["2024-1-01", "2028-02-29", 1000, "unpadded month"],
    ["2024-01-01T00:00:00Z", "2028-02-29", 1000, "timestamp instead of a date"],
    ["2024-02-29", "2028-02-29", 0, "zero quantity"],
    ["2024-02-29", "2028-02-29", 1.5, "fractional quantity"],
  ] as const;
  for (const [manufactureDate, expiryDate, quantity, label] of rejected) {
    let threw = false;
    try {
      buildRegisterBatchMessage({
        caller: "g1pv2jjdlz9cast4u9d4e55j0c6ekyzelaa32nyt",
        realmPath: "gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay",
        batchId: "batch-amx-001",
        productId: "prod-amx",
        lotNumber: "LOT-A1",
        manufactureDate,
        expiryDate,
        quantity,
      });
    } catch {
      threw = true;
    }
    check(`rejects ${label}`, threw);
  }

  console.log(failures === 0 ? "\nall decoder checks passed" : `\n${failures} check(s) failed`);
  process.exit(failures === 0 ? 0 : 1);
}

void adapterChecks();
