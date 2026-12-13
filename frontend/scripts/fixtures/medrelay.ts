/**
 * Fixtures with the field order of the realm's structs (realm.gno), encoded in
 * the wire format captured from a live node.
 *
 * These are test data for exercising the decoder and adapter. They do not
 * represent live chain state.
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

// ---- New fixtures for expanded public read surface ----

export const inventoryPosition = gnoStruct(`${MODULE}.InventoryPosition`, [
  gnoString("org-mfr"),
  gnoString("batch-amx-001"),
  gnoInt(500),
  gnoInt(200),
]);

export const transfer = gnoStruct(`${MODULE}.Transfer`, [
  gnoString("transfer-001"),
  gnoString("batch-amx-001"),
  gnoString("org-mfr"),
  gnoString("org-dist"),
  gnoInt(100),
  gnoNamedString(`${MODULE}.TransferStatus`, "Pending"),
  gnoTime("2026-11-28T10:00:00Z"),
  gnoAddress("g1pv2jjdlz9cast4u9d4e55j0c6ekyzelaa32nyt"),
  gnoTime(null),
  gnoAddress(""),
  gnoTime(null),
  gnoAddress(""),
  gnoTime(null),
  gnoAddress(""),
]);

export const auditRecord = gnoStruct(`${MODULE}.AuditRecord`, [
  gnoString("transfer-001"),
  gnoString(""),
  gnoNamedString(`${MODULE}.AuditAction`, "TransferInitiated"),
  gnoString("org-mfr"),
  gnoAddress("g1pv2jjdlz9cast4u9d4e55j0c6ekyzelaa32nyt"),
  gnoTime("2026-11-28T10:00:00Z"),
]);

export const recallAcknowledgement = gnoStruct(`${MODULE}.RecallAcknowledgement`, [
  gnoString("recall-001"),
  gnoString("org-dist"),
  gnoAddress("g1distaddr1234567890123456789012345678901234"),
  gnoTime("2026-11-28T11:00:00Z"),
]);

export const recallResponse = gnoStruct(`${MODULE}.RecallResponse`, [
  gnoString("recall-001"),
  gnoString("org-dist"),
  gnoAddress("g1distaddr1234567890123456789012345678901234"),
  gnoInt(300),
  gnoInt(150),
  gnoInt(50),
  gnoInt(25),
  gnoInt(25),
  gnoInt(50),
  gnoTime("2026-11-28T12:00:00Z"),
]);

export const recallOversight = gnoStruct(`${MODULE}.RecallOversight`, [
  recall,
  gnoSlice(`${MODULE}.RecallAcknowledgement`, [recallAcknowledgement]),
  gnoSlice(`${MODULE}.RecallResponse`, [recallResponse]),
  gnoSlice(`${MODULE}.AuditRecord`, [auditRecord]),
]);
