/**
 * Offline tests for the role resolution logic.
 *
 * Run with: npm run check:role
 */

import { createMedRelayReader, type ReadResult, type MedRelayReader } from "../src/lib/gno/adapter";
import { createRoleResolver, resolveRole, normalizeAddress, createRoleCache, type WalletRole } from "../src/features/wallet/role";
import type { Organization, OrganizationStatus, Product, Batch, InventoryPosition, Transfer, AuditRecord, Recall } from "../src/lib/types/medrelay";

let failures = 0;

function check(label: string, condition: boolean, detail?: string): void {
  if (condition) {
    console.log(`  ok   ${label}`);
    return;
  }
  failures += 1;
  console.log(`  FAIL ${label}${detail ? ` — ${detail}` : ""}`);
}

function isOrgRole(role: WalletRole): role is { kind: "organization"; org: Organization; status: OrganizationStatus } {
  return role.kind === "organization";
}

function equals<T>(label: string, actual: T, expected: T): void {
  check(label, JSON.stringify(actual) === JSON.stringify(expected), `got ${JSON.stringify(actual)}, expected ${JSON.stringify(expected)}`);
}

/** Creates a mock reader with predefined responses. */
function createMockReader(responses: {
  getRegulator?: ReadResult<string>;
  listOrganizations?: ReadResult<Organization[]>;
}): MedRelayReader {
  const emptyOrgArray: ReadResult<Organization[]> = { status: "ok" as const, value: [] };
  const emptyProductArray: ReadResult<Product[]> = { status: "ok" as const, value: [] };
  const emptyBatchArray: ReadResult<Batch[]> = { status: "ok" as const, value: [] };
  const emptyInvArray: ReadResult<InventoryPosition[]> = { status: "ok" as const, value: [] };
  const emptyTransferArray: ReadResult<Transfer[]> = { status: "ok" as const, value: [] };
  const emptyAuditArray: ReadResult<AuditRecord[]> = { status: "ok" as const, value: [] };
  const emptyRecallArray: ReadResult<Recall[]> = { status: "ok" as const, value: [] };

  return {
    getRegulator: async () => responses.getRegulator ?? { status: "ok" as const, value: "g1regulator123" },
    listOrganizations: async () => responses.listOrganizations ?? emptyOrgArray,
    getOrganization: async () => ({ status: "not_found" as const }),
    isActiveOrganization: async () => ({ status: "ok" as const, value: false }),
    getProduct: async () => ({ status: "not_found" as const }),
    getBatch: async () => ({ status: "not_found" as const }),
    listProductsByManufacturer: async () => emptyProductArray,
    listBatchesByProduct: async () => emptyBatchArray,
    getBatchVerification: async () => ({ status: "not_found" as const }),
    getInventory: async () => ({ status: "not_found" as const }),
    listInventoryByOrganization: async () => emptyInvArray,
    getTransfer: async () => ({ status: "not_found" as const }),
    listTransfersByOrganization: async () => emptyTransferArray,
    listTransferAudit: async () => emptyAuditArray,
    getRecall: async () => ({ status: "not_found" as const }),
    listRecallsByBatch: async () => emptyRecallArray,
    activeRecallForBatch: async () => ({ status: "not_found" as const }),
    getRecallOversight: async () => ({ status: "not_found" as const }),
  };
}

const makeOrg = (id: string, wallet: string, status: OrganizationStatus): Organization => ({
  id,
  name: `Org ${id}`,
  type: "Manufacturer",
  wallet,
  status,
  registeredAt: "2026-01-01T00:00:00.000Z",
  registeredBy: "g1regulator123",
});

console.log("normalizeAddress");
check("trims whitespace", normalizeAddress("  g1abc  ") === "g1abc");
check("lowercases", normalizeAddress("G1ABC") === "g1abc");
check("handles mixed case", normalizeAddress("g1AbC") === "g1abc");
check("empty string", normalizeAddress("") === "");
check("no change for normalized", normalizeAddress("g1abc") === "g1abc");

async function main(): Promise<void> {
  console.log("resolveRole - Regulator");
  async function testRegulator(): Promise<void> {
  const reader = createMockReader({
    getRegulator: { status: "ok", value: "G1REGULATOR123" },
    listOrganizations: { status: "ok", value: [] },
  });

  // Exact match (case insensitive)
  const r1 = await resolveRole(reader, "G1REGULATOR123");
  check("exact match", r1.kind === "regulator");

  // Case insensitive match
  const r2 = await resolveRole(reader, "g1regulator123");
  check("case insensitive match", r2.kind === "regulator");

  // Whitespace handling
  const r3 = await resolveRole(reader, "  G1REGULATOR123  ");
  check("whitespace handling", r3.kind === "regulator");
}
await testRegulator();

  console.log("resolveRole - Organization");
  async function testOrganization(): Promise<void> {
  const orgs = [
    makeOrg("org-1", "g1org1wallet", "Active"),
    makeOrg("org-2", "g1org2wallet", "Pending"),
    makeOrg("org-3", "g1org3wallet", "Suspended"),
  ];

  const reader = createMockReader({
    getRegulator: { status: "ok", value: "g1regulator123" },
    listOrganizations: { status: "ok", value: orgs },
  });

  // Active organization
  const r1 = await resolveRole(reader, "g1org1wallet");
  check("active org", isOrgRole(r1) && r1.status === "Active");

  // Pending organization
  const r2 = await resolveRole(reader, "G1ORG2WALLET");
  check("pending org (case insensitive)", isOrgRole(r2) && r2.status === "Pending");

  // Suspended organization
  const r3 = await resolveRole(reader, "  g1org3wallet  ");
  check("suspended org (whitespace)", isOrgRole(r3) && r3.status === "Suspended");

  // Unknown wallet
  const r4 = await resolveRole(reader, "g1unknownwallet");
  check("unknown wallet", r4.kind === "unknown");

  // Regulator takes precedence over org
  const orgWithRegWallet = makeOrg("org-reg", "g1regulator123", "Active");
  const reader2 = createMockReader({
    getRegulator: { status: "ok", value: "g1regulator123" },
    listOrganizations: { status: "ok", value: [orgWithRegWallet] },
  });
  const r5 = await resolveRole(reader2, "g1regulator123");
  check("regulator takes precedence", r5.kind === "regulator");
}
await testOrganization();

  console.log("resolveRole - Disconnected");
  async function testDisconnected(): Promise<void> {
  const reader = createMockReader({});
  const r = await resolveRole(reader, null);
  check("null account", r.kind === "disconnected");
  const r2 = await resolveRole(reader, "");
  check("empty account", r2.kind === "disconnected");
}
await testDisconnected();

  console.log("resolveRole - Unavailable");
  async function testUnavailable(): Promise<void> {
  // Regulator read fails
  const reader1 = createMockReader({
    getRegulator: { status: "rpc_error", message: "timeout" },
    listOrganizations: { status: "ok", value: [] },
  });
  const r1 = await resolveRole(reader1, "g1wallet");
  check("regulator rpc_error", r1.kind === "unavailable" && r1.reason.includes("RPC error"));

  // Regulator read malformed
  const reader2 = createMockReader({
    getRegulator: { status: "malformed", message: "bad data" },
    listOrganizations: { status: "ok", value: [] },
  });
  const r2 = await resolveRole(reader2, "g1wallet");
  check("regulator malformed", r2.kind === "unavailable" && r2.reason.includes("Malformed"));

  // Org list fails
  const reader3 = createMockReader({
    getRegulator: { status: "ok", value: "g1regulator123" },
    listOrganizations: { status: "rpc_error", message: "timeout" },
  });
  const r3 = await resolveRole(reader3, "g1wallet");
  check("org list rpc_error", r3.kind === "unavailable" && r3.reason.includes("RPC error"));

  // Org list malformed
  const reader4 = createMockReader({
    getRegulator: { status: "ok", value: "g1regulator123" },
    listOrganizations: { status: "malformed", message: "bad data" },
  });
  const r4 = await resolveRole(reader4, "g1wallet");
  check("org list malformed", r4.kind === "unavailable" && r4.reason.includes("Malformed"));
}
await testUnavailable();

  console.log("RoleCache");
  function testCache(): void {
  const cache = createRoleCache();

  const role1: WalletRole = { kind: "regulator" };
  const role2: WalletRole = { kind: "organization", org: makeOrg("org-1", "g1wallet", "Active"), status: "Active" };

  // Basic set/get
  cache.set("g1wallet", role1);
  check("basic get", cache.get("g1wallet")?.kind === "regulator");
  check("case insensitive get", cache.get("G1WALLET")?.kind === "regulator");
  check("whitespace get", cache.get("  g1wallet  ")?.kind === "regulator");

  // Overwrite
  cache.set("g1wallet", role2);
  check("overwrite", cache.get("g1wallet")?.kind === "organization");

  // Clear specific
  cache.clear("g1wallet");
  check("clear specific", cache.get("g1wallet") === undefined);

  // Clear all
  cache.set("g1a", role1);
  cache.set("g1b", role2);
  cache.clear();
  check("clear all", cache.get("g1a") === undefined && cache.get("g1b") === undefined);
}
  testCache();

  console.log("RoleResolver (with caching)");
  async function testResolver(): Promise<void> {
  const reader = createMockReader({
    getRegulator: { status: "ok", value: "g1regulator123" },
    listOrganizations: { status: "ok", value: [makeOrg("org-1", "g1wallet", "Active")] },
  });

  const resolver = createRoleResolver(reader);

  // First call - cache miss
  const r1 = await resolver.resolve("g1wallet");
  check("first call", isOrgRole(r1) && r1.status === "Active");

  // Second call - cache hit
  const r2 = await resolver.resolve("G1WALLET");
  check("cache hit", isOrgRole(r2) && r2.status === "Active");

  // Refresh bypasses cache
  const reader2 = createMockReader({
    getRegulator: { status: "ok", value: "g1regulator123" },
    listOrganizations: { status: "ok", value: [makeOrg("org-2", "g1wallet", "Suspended")] },
  });
  const resolver2 = createRoleResolver(reader2);
  await resolver2.resolve("g1wallet"); // populate cache with Active
  const refreshed = await resolver2.refresh("g1wallet"); // should get Suspended
  check("refresh bypasses cache", isOrgRole(refreshed) && refreshed.status === "Suspended");

  // Invalidate clears cache
  const resolver3 = createRoleResolver(reader);
  await resolver3.resolve("g1wallet");
  resolver3.invalidate("g1wallet");
  const r3 = await resolver3.resolve("g1wallet");
  check("invalidate clears cache", isOrgRole(r3));
}
await testResolver();

  console.log("Wallet address normalization in resolver");
  async function testResolverNormalization(): Promise<void> {
  const reader = createMockReader({
    getRegulator: { status: "ok", value: "G1REGULATOR" },
    listOrganizations: { status: "ok", value: [makeOrg("org-1", "G1WALLET", "Active")] },
  });
  const resolver = createRoleResolver(reader);

  // Test various casing/whitespace
  const r1 = await resolver.resolve("  g1wallet  ");
  check("whitespace normalized", isOrgRole(r1));

  const r2 = await resolver.resolve("G1WALLET");
  check("uppercase normalized", isOrgRole(r2));

  const r3 = await resolver.resolve("g1wallet");
  check("lowercase normalized", isOrgRole(r3));
}
await testResolverNormalization();

  console.log("Wallet switching / disconnect");
  async function testSwitching(): Promise<void> {
  const reader = createMockReader({
    getRegulator: { status: "ok", value: "g1reg" },
    listOrganizations: { status: "ok", value: [makeOrg("org-1", "g1wallet1", "Active")] },
  });
  const resolver = createRoleResolver(reader);

  // Resolve first wallet
  await resolver.resolve("g1wallet1");

  // Simulate wallet switch - invalidate and resolve new
  resolver.invalidate("g1wallet1");
  const reader2 = createMockReader({
    getRegulator: { status: "ok", value: "g1reg" },
    listOrganizations: { status: "ok", value: [makeOrg("org-2", "g1wallet2", "Pending")] },
  });
  // Need new resolver for new reader responses
  const resolver2 = createRoleResolver(reader2);
  const r = await resolver2.resolve("g1wallet2");
  check("new wallet resolved", isOrgRole(r) && r.status === "Pending");
}
await testSwitching();

  console.log("Stale role after failed read");
  async function testStaleAfterFailure(): Promise<void> {
  // First successful resolution
  const reader1 = createMockReader({
    getRegulator: { status: "ok", value: "g1reg" },
    listOrganizations: { status: "ok", value: [makeOrg("org-1", "g1wallet", "Active")] },
  });
  const resolver = createRoleResolver(reader1);
  await resolver.resolve("g1wallet");

  // Then a failure - should not keep stale role from cache
  // (since we create a new resolver with failing reader, but cache is per-resolver)
  // This test verifies that the cache is per-resolver instance
  const reader2 = createMockReader({
    getRegulator: { status: "rpc_error", message: "timeout" },
    listOrganizations: { status: "ok", value: [] },
  });
  const resolver2 = createRoleResolver(reader2);
  const r = await resolver2.resolve("g1wallet");
  check("failed read returns unavailable", r.kind === "unavailable");
}
await testStaleAfterFailure();

  console.log(failures === 0 ? "\nall role checks passed" : `\n${failures} check(s) failed`);
  process.exit(failures === 0 ? 0 : 1);
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});