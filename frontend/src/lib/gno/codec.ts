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
  Batch,
  BatchVerification,
  Organization,
  OrganizationStatus,
  OrganizationType,
  Product,
  ProductStatus,
  Recall,
  RecallSeverity,
  RecallStatus,
  RecallSummary,
} from "../types/medrelay";

function at(fields: AminoTypedValue[], index: number, typeName: string, fieldName: string): AminoTypedValue {
  const field = fields[index];
  if (field === undefined) {
    throw new GnoDecodeError(`${typeName} is missing field #${index} (${fieldName}); the realm struct changed`);
  }
  return field;
}

export function decodeOrganization(tv: AminoTypedValue): Organization {
  const fields = readStructFields(tv, "Organization");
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
