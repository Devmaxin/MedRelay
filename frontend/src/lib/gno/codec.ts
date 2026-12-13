/**
 * Turns positional Amino struct values into the domain types in
 * `lib/types/medrelay.ts`.
 *
 * Field indices come from the realm's struct declarations (realm.gno) and were
 * checked against a live `gnodev` node. If a field is added to a realm struct,
 * these decoders must be updated in the same place — there are no field names
 * in the payload to key off.
 */

import { GnoDecodeError } from "./errors";
import {
  readAddress,
  readBool,
  readInt,
  readSlice,
  readString,
  readStructFields,
  readTime,
  type AminoTypedValue,
} from "./typedvalue";
import type {
  AuditAction,
  AuditRecord,
  Batch,
  BatchVerification,
  InventoryPosition,
  Organization,
  OrganizationStatus,
  OrganizationType,
  Product,
  ProductStatus,
  Recall,
  RecallAcknowledgement,
  RecallOversight,
  RecallResponse,
  RecallSeverity,
  RecallStatus,
  RecallSummary,
  Transfer,
  TransferStatus,
} from "../types/medrelay";

/** Valid TransferStatus values from realm.gno:114-119. */
const VALID_TRANSFER_STATUS = new Set<TransferStatus>(["Pending", "Accepted", "Rejected", "Cancelled"]);

/** Valid AuditAction values from realm.gno:146-157. */
const VALID_AUDIT_ACTION = new Set<AuditAction>([
  "TransferInitiated",
  "TransferAccepted",
  "TransferRejected",
  "TransferCancelled",
  "TransferRecallResolved",
  "RecallIssued",
  "RecallCleared",
  "RecallAcknowledged",
  "RecallResponseSubmitted",
]);

function at(fields: AminoTypedValue[], index: number, typeName: string, fieldName: string): AminoTypedValue {
  const field = fields[index];
  if (field === undefined) {
    throw new GnoDecodeError(`${typeName} is missing field #${index} (${fieldName}); the realm struct changed`);
  }
  return field;
}

/**
 * Ensures a struct has exactly the expected number of fields.
 * Amino encodes zero values as missing entries, so a shorter array means
 * trailing zero fields. Extra fields indicate a schema change.
 */
function assertExactFieldCount(fields: AminoTypedValue[], typeName: string, expected: number): void {
  if (fields.length !== expected) {
    throw new GnoDecodeError(
      `${typeName} has ${fields.length} fields, expected exactly ${expected}; the realm struct changed`,
    );
  }
}

export function decodeOrganization(tv: AminoTypedValue): Organization {
  const fields = readStructFields(tv, "Organization");
  assertExactFieldCount(fields, "Organization", 7);
  return {
    id: readString(at(fields, 0, "Organization", "ID")),
    name: readString(at(fields, 1, "Organization", "Name")),
    type: readString(at(fields, 2, "Organization", "Type")) as OrganizationType,
    wallet: readAddress(at(fields, 3, "Organization", "Wallet")),
    status: readString(at(fields, 4, "Organization", "Status")) as OrganizationStatus,
    registeredAt: readTime(at(fields, 5, "Organization", "RegisteredAt"), "Organization.RegisteredAt"),
    registeredBy: readAddress(at(fields, 6, "Organization", "RegisteredBy")),
  };
}

export function decodeProduct(tv: AminoTypedValue): Product {
  const fields = readStructFields(tv, "Product");
  assertExactFieldCount(fields, "Product", 8);
  return {
    id: readString(at(fields, 0, "Product", "ID")),
    name: readString(at(fields, 1, "Product", "Name")),
    code: readString(at(fields, 2, "Product", "Code")),
    description: readString(at(fields, 3, "Product", "Description")),
    manufacturerId: readString(at(fields, 4, "Product", "ManufacturerID")),
    status: readString(at(fields, 5, "Product", "Status")) as ProductStatus,
    registeredAt: readTime(at(fields, 6, "Product", "RegisteredAt"), "Product.RegisteredAt"),
    registeredBy: readAddress(at(fields, 7, "Product", "RegisteredBy")),
  };
}

export function decodeBatch(tv: AminoTypedValue): Batch {
  const fields = readStructFields(tv, "Batch");
  assertExactFieldCount(fields, "Batch", 10);
  return {
    id: readString(at(fields, 0, "Batch", "ID")),
    productId: readString(at(fields, 1, "Batch", "ProductID")),
    manufacturerId: readString(at(fields, 2, "Batch", "ManufacturerID")),
    lotNumber: readString(at(fields, 3, "Batch", "LotNumber")),
    manufactureDate: readTime(at(fields, 4, "Batch", "ManufactureDate"), "Batch.ManufactureDate"),
    expiryDate: readTime(at(fields, 5, "Batch", "ExpiryDate"), "Batch.ExpiryDate"),
    initialQuantity: readInt(at(fields, 6, "Batch", "InitialQuantity"), "Batch.InitialQuantity"),
    recalled: readBool(at(fields, 7, "Batch", "Recalled")),
    registeredAt: readTime(at(fields, 8, "Batch", "RegisteredAt"), "Batch.RegisteredAt"),
    registeredBy: readAddress(at(fields, 9, "Batch", "RegisteredBy")),
  };
}

export function decodeRecallSummary(tv: AminoTypedValue): RecallSummary {
  const fields = readStructFields(tv, "RecallSummary");
  assertExactFieldCount(fields, "RecallSummary", 8);
  return {
    recallId: readString(at(fields, 0, "RecallSummary", "RecallID")),
    reason: readString(at(fields, 1, "RecallSummary", "Reason")),
    severity: readString(at(fields, 2, "RecallSummary", "Severity")) as RecallSeverity,
    status: readString(at(fields, 3, "RecallSummary", "Status")) as RecallStatus,
    issuedAt: readTime(at(fields, 4, "RecallSummary", "IssuedAt"), "RecallSummary.IssuedAt"),
    issuedBy: readAddress(at(fields, 5, "RecallSummary", "IssuedBy")),
    clearedAt: readTime(at(fields, 6, "RecallSummary", "ClearedAt"), "RecallSummary.ClearedAt"),
    clearedBy: readAddress(at(fields, 7, "RecallSummary", "ClearedBy")),
  };
}

export function decodeRecall(tv: AminoTypedValue): Recall {
  const fields = readStructFields(tv, "Recall");
  assertExactFieldCount(fields, "Recall", 9);
  return {
    recallId: readString(at(fields, 0, "Recall", "ID")),
    batchId: readString(at(fields, 1, "Recall", "BatchID")),
    reason: readString(at(fields, 2, "Recall", "Reason")),
    severity: readString(at(fields, 3, "Recall", "Severity")) as RecallSeverity,
    status: readString(at(fields, 4, "Recall", "Status")) as RecallStatus,
    issuedAt: readTime(at(fields, 5, "Recall", "IssuedAt"), "Recall.IssuedAt"),
    issuedBy: readAddress(at(fields, 6, "Recall", "IssuedBy")),
    clearedAt: readTime(at(fields, 7, "Recall", "ClearedAt"), "Recall.ClearedAt"),
    clearedBy: readAddress(at(fields, 8, "Recall", "ClearedBy")),
  };
}

export function decodeBatchVerification(tv: AminoTypedValue): BatchVerification {
  const fields = readStructFields(tv, "BatchVerification");
  assertExactFieldCount(fields, "BatchVerification", 17);
  const history = readSlice(
    at(fields, 16, "BatchVerification", "RecallHistory"),
    "BatchVerification.RecallHistory",
  ).map(decodeRecallSummary);

  return {
    batchId: readString(at(fields, 0, "BatchVerification", "BatchID")),
    productId: readString(at(fields, 1, "BatchVerification", "ProductID")),
    productName: readString(at(fields, 2, "BatchVerification", "ProductName")),
    manufacturerId: readString(at(fields, 3, "BatchVerification", "ManufacturerID")),
    manufacturerName: readString(at(fields, 4, "BatchVerification", "ManufacturerName")),
    lotNumber: readString(at(fields, 5, "BatchVerification", "LotNumber")),
    manufactureDate: readTime(at(fields, 6, "BatchVerification", "ManufactureDate"), "BatchVerification.ManufactureDate"),
    expiryDate: readTime(at(fields, 7, "BatchVerification", "ExpiryDate"), "BatchVerification.ExpiryDate"),
    initialQuantity: readInt(at(fields, 8, "BatchVerification", "InitialQuantity"), "BatchVerification.InitialQuantity"),
    recalled: readBool(at(fields, 9, "BatchVerification", "Recalled")),
    expired: readBool(at(fields, 10, "BatchVerification", "Expired")),
    activeRecallId: readString(at(fields, 11, "BatchVerification", "ActiveRecallID")),
    recallReason: readString(at(fields, 12, "BatchVerification", "RecallReason")),
    recallSeverity: readString(at(fields, 13, "BatchVerification", "RecallSeverity")) as RecallSeverity,
    recallIssuedAt: readTime(at(fields, 14, "BatchVerification", "RecallIssuedAt"), "BatchVerification.RecallIssuedAt"),
    recallIssuedBy: readAddress(at(fields, 15, "BatchVerification", "RecallIssuedBy")),
    recallHistory: history,
  };
}

// ---- New decoders for the expanded public read surface ----

export function decodeInventoryPosition(tv: AminoTypedValue): InventoryPosition {
  const fields = readStructFields(tv, "InventoryPosition");
  assertExactFieldCount(fields, "InventoryPosition", 4);
  return {
    organizationId: readString(at(fields, 0, "InventoryPosition", "OrganizationID")),
    batchId: readString(at(fields, 1, "InventoryPosition", "BatchID")),
    available: readInt(at(fields, 2, "InventoryPosition", "Available"), "InventoryPosition.Available"),
    reserved: readInt(at(fields, 3, "InventoryPosition", "Reserved"), "InventoryPosition.Reserved"),
  };
}

export function decodeTransfer(tv: AminoTypedValue): Transfer {
  const fields = readStructFields(tv, "Transfer");
  assertExactFieldCount(fields, "Transfer", 14);
  const status = readString(at(fields, 5, "Transfer", "Status"));
  if (!VALID_TRANSFER_STATUS.has(status as TransferStatus)) {
    throw new GnoDecodeError(`Transfer has invalid status: ${status}`);
  }
  return {
    id: readString(at(fields, 0, "Transfer", "ID")),
    batchId: readString(at(fields, 1, "Transfer", "BatchID")),
    senderId: readString(at(fields, 2, "Transfer", "SenderID")),
    recipientId: readString(at(fields, 3, "Transfer", "RecipientID")),
    quantity: readInt(at(fields, 4, "Transfer", "Quantity"), "Transfer.Quantity"),
    status: status as TransferStatus,
    initiatedAt: readTime(at(fields, 6, "Transfer", "InitiatedAt"), "Transfer.InitiatedAt"),
    initiatedBy: readAddress(at(fields, 7, "Transfer", "InitiatedBy")),
    acceptedAt: readTime(at(fields, 8, "Transfer", "AcceptedAt"), "Transfer.AcceptedAt"),
    acceptedBy: readAddress(at(fields, 9, "Transfer", "AcceptedBy")),
    rejectedAt: readTime(at(fields, 10, "Transfer", "RejectedAt"), "Transfer.RejectedAt"),
    rejectedBy: readAddress(at(fields, 11, "Transfer", "RejectedBy")),
    cancelledAt: readTime(at(fields, 12, "Transfer", "CancelledAt"), "Transfer.CancelledAt"),
    cancelledBy: readAddress(at(fields, 13, "Transfer", "CancelledBy")),
  };
}

export function decodeAuditRecord(tv: AminoTypedValue): AuditRecord {
  const fields = readStructFields(tv, "AuditRecord");
  assertExactFieldCount(fields, "AuditRecord", 6);
  const action = readString(at(fields, 2, "AuditRecord", "Action"));
  if (!VALID_AUDIT_ACTION.has(action as AuditAction)) {
    throw new GnoDecodeError(`AuditRecord has invalid action: ${action}`);
  }
  return {
    transferId: readString(at(fields, 0, "AuditRecord", "TransferID")),
    recallId: readString(at(fields, 1, "AuditRecord", "RecallID")),
    action: action as AuditAction,
    organizationId: readString(at(fields, 3, "AuditRecord", "OrganizationID")),
    wallet: readAddress(at(fields, 4, "AuditRecord", "Wallet")),
    timestamp: readTime(at(fields, 5, "AuditRecord", "Timestamp"), "AuditRecord.Timestamp"),
  };
}

export function decodeRecallAcknowledgement(tv: AminoTypedValue): RecallAcknowledgement {
  const fields = readStructFields(tv, "RecallAcknowledgement");
  assertExactFieldCount(fields, "RecallAcknowledgement", 4);
  return {
    recallId: readString(at(fields, 0, "RecallAcknowledgement", "RecallID")),
    organizationId: readString(at(fields, 1, "RecallAcknowledgement", "OrganizationID")),
    wallet: readAddress(at(fields, 2, "RecallAcknowledgement", "Wallet")),
    acknowledgedAt: readTime(at(fields, 3, "RecallAcknowledgement", "AcknowledgedAt"), "RecallAcknowledgement.AcknowledgedAt"),
  };
}

export function decodeRecallResponse(tv: AminoTypedValue): RecallResponse {
  const fields = readStructFields(tv, "RecallResponse");
  assertExactFieldCount(fields, "RecallResponse", 10);
  return {
    recallId: readString(at(fields, 0, "RecallResponse", "RecallID")),
    organizationId: readString(at(fields, 1, "RecallResponse", "OrganizationID")),
    wallet: readAddress(at(fields, 2, "RecallResponse", "Wallet")),
    ledgerHolding: readInt(at(fields, 3, "RecallResponse", "LedgerHolding"), "RecallResponse.LedgerHolding"),
    quarantined: readInt(at(fields, 4, "RecallResponse", "Quarantined"), "RecallResponse.Quarantined"),
    dispensedBeforeRecall: readInt(at(fields, 5, "RecallResponse", "DispensedBeforeRecall"), "RecallResponse.DispensedBeforeRecall"),
    damaged: readInt(at(fields, 6, "RecallResponse", "Damaged"), "RecallResponse.Damaged"),
    returned: readInt(at(fields, 7, "RecallResponse", "Returned"), "RecallResponse.Returned"),
    unreconciled: readInt(at(fields, 8, "RecallResponse", "Unreconciled"), "RecallResponse.Unreconciled"),
    submittedAt: readTime(at(fields, 9, "RecallResponse", "SubmittedAt"), "RecallResponse.SubmittedAt"),
  };
}

export function decodeRecallOversight(tv: AminoTypedValue): RecallOversight {
  const fields = readStructFields(tv, "RecallOversight");
  assertExactFieldCount(fields, "RecallOversight", 4);
  return {
    recall: decodeRecall(at(fields, 0, "RecallOversight", "Recall")),
    acknowledgements: readSlice(
      at(fields, 1, "RecallOversight", "Acknowledgements"),
      "RecallOversight.Acknowledgements",
    ).map(decodeRecallAcknowledgement),
    responses: readSlice(
      at(fields, 2, "RecallOversight", "Responses"),
      "RecallOversight.Responses",
    ).map(decodeRecallResponse),
    audit: readSlice(
      at(fields, 3, "RecallOversight", "Audit"),
      "RecallOversight.Audit",
    ).map(decodeAuditRecord),
  };
}

/** Decodes a scalar address value (used by GetRegulator). */
export function decodeAddress(tv: AminoTypedValue): string {
  return readAddress(tv);
}
