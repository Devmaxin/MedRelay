/**
 * Fixtures with the field order of the realm's structs (realm.gno), encoded in
 * the wire format captured from a live node.
 *
 * These are test data, not chain data: a batch cannot currently be created
 * on-chain through the public message path (see README), so the batch-shaped
 * records here are what the decoder and the UI are exercised with.
 */

import {
  gnoAddress,
  gnoBool,
  gnoInt,
  gnoNamedString,
  gnoSlice,
  gnoString,
  gnoStruct,
  gnoTime,
} from "./wire";

const MODULE = "gno.land/r/g1j5xqmjd8vhpdylmqgwdds22us9r9efr8wn22cp/medrelay";

export const organization = gnoStruct(`${MODULE}.Organization`, [
  gnoString("org-mfr"),
  gnoString("Acme Pharma"),
  gnoNamedString(`${MODULE}.OrganizationType`, "Manufacturer"),
  gnoAddress("g1pv2jjdlz9cast4u9d4e55j0c6ekyzelaa32nyt"),
  gnoNamedString(`${MODULE}.OrganizationStatus`, "Active"),
  gnoTime("2026-11-27T22:16:23Z"),
  gnoAddress("g1pv2jjdlz9cast4u9d4e55j0c6ekyzelaa32nyt"),
]);

export const product = gnoStruct(`${MODULE}.Product`, [
  gnoString("prod-amx"),
  gnoString("Amoxicillin 500mg"),
  gnoString("AMX500"),
  gnoString("Capsules, 20 per box"),
  gnoString("org-mfr"),
  gnoNamedString(`${MODULE}.ProductStatus`, "Registered"),
  gnoTime("2026-11-27T22:16:45Z"),
  gnoAddress("g1pv2jjdlz9cast4u9d4e55j0c6ekyzelaa32nyt"),
]);

export const batch = gnoStruct(`${MODULE}.Batch`, [
  gnoString("batch-amx-001"),
  gnoString("prod-amx"),
  gnoString("org-mfr"),
  gnoString("LOT-AMX-001"),
  gnoTime("2026-01-15T00:00:00Z"),
  gnoTime("2027-01-15T00:00:00Z"),
  gnoInt(1000),
  gnoBool(false),
  gnoTime("2026-11-27T22:17:02Z"),
  gnoAddress("g1pv2jjdlz9cast4u9d4e55j0c6ekyzelaa32nyt"),
]);

export const recall = gnoStruct(`${MODULE}.Recall`, [
  gnoString("recall-001"),
  gnoString("batch-amx-001"),
  gnoString("Subpotent batch reported by the license holder"),
  gnoNamedString(`${MODULE}.RecallSeverity`, "High"),
  gnoNamedString(`${MODULE}.RecallStatus`, "Active"),
  gnoTime("2026-11-28T09:00:00Z"),
  gnoAddress("g1pv2jjdlz9cast4u9d4e55j0c6ekyzelaa32nyt"),
  gnoTime(null),
  gnoAddress(""),
]);

export const recallSummary = gnoStruct(`${MODULE}.RecallSummary`, [
  gnoString("recall-001"),
  gnoString("Subpotent batch reported by the license holder"),
  gnoNamedString(`${MODULE}.RecallSeverity`, "High"),
  gnoNamedString(`${MODULE}.RecallStatus`, "Active"),
  gnoTime("2026-11-28T09:00:00Z"),
  gnoAddress("g1pv2jjdlz9cast4u9d4e55j0c6ekyzelaa32nyt"),
  gnoTime(null),
  gnoAddress(""),
]);

export const batchVerification = gnoStruct(`${MODULE}.BatchVerification`, [
  gnoString("batch-amx-001"),
  gnoString("prod-amx"),
  gnoString("Amoxicillin 500mg"),
  gnoString("org-mfr"),
  gnoString("Acme Pharma"),
  gnoString("LOT-AMX-001"),
  gnoTime("2026-01-15T00:00:00Z"),
  gnoTime("2027-01-15T00:00:00Z"),
  gnoInt(1000),
  gnoBool(true),
  gnoBool(false),
  gnoString("recall-001"),
  gnoString("Subpotent batch reported by the license holder"),
  gnoNamedString(`${MODULE}.RecallSeverity`, "High"),
  gnoTime("2026-11-28T09:00:00Z"),
  gnoAddress("g1pv2jjdlz9cast4u9d4e55j0c6ekyzelaa32nyt"),
  gnoSlice(`${MODULE}.RecallSummary`, [recallSummary]),
]);

export const batchVerificationNoRecall = gnoStruct(`${MODULE}.BatchVerification`, [
  gnoString("batch-clean-001"),
  gnoString("prod-amx"),
  gnoString("Amoxicillin 500mg"),
  gnoString("org-mfr"),
  gnoString("Acme Pharma"),
  gnoString("LOT-CLEAN-001"),
  gnoTime("2025-01-15T00:00:00Z"),
  gnoTime("2026-01-15T00:00:00Z"),
  gnoInt(250),
  gnoBool(false),
  gnoBool(true),
  gnoString(""),
  gnoString(""),
  gnoNamedString(`${MODULE}.RecallSeverity`, ""),
  gnoTime(null),
  gnoAddress(""),
  gnoSlice(`${MODULE}.RecallSummary`, []),
]);
