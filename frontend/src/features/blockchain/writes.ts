/**
 * Message builders for every write the realm exposes.
 *
 * Each builder mirrors one `func` in `realm.gno` exactly: argument order and
 * types are the realm's, and nothing is sent that the realm would reject as
 * malformed on the client before the wallet opens. Client-side validation is a
 * convenience, never the authority: panics from the realm are shown verbatim.
 *
 * Builders are pure and take no wallet, so they can be exercised without a
 * browser or an extension.
 */

import type { AdenaContractMessage } from "@/features/wallet/adena";
import { buildRealmCallMessage } from "@/features/wallet/adena";
import type { OrganizationType, RecallSeverity } from "@/lib/types/medrelay";
import { isCalendarDate } from "./batchRegistration";

const ID_PATTERN = /^[A-Za-z0-9_-]{1,64}$/;
const CODE_PATTERN = /^[A-Za-z0-9_.-]{1,64}$/;
const LOT_PATTERN = /^[A-Za-z0-9_./-]{1,64}$/;
const ADDRESS_PATTERN = /^g1[0-9a-z]{38}$/;

export interface WriteContext {
  caller: string;
  realmPath: string;
}

function trimmed(value: string): string {
  return value.trim();
}

export function requireId(value: string, label: string): string {
  const id = trimmed(value);
  if (!ID_PATTERN.test(id)) {
    throw new Error(`${label} must be 1–64 characters using letters, digits, "-" or "_".`);
  }
  return id;
}

export function requireCode(value: string): string {
  const code = trimmed(value);
  if (!CODE_PATTERN.test(code)) {
    throw new Error('Product code must be 1–64 characters using letters, digits, ".", "-" or "_".');
  }
  return code;
}

export function requireLot(value: string): string {
  const lot = trimmed(value);
  if (!LOT_PATTERN.test(lot)) {
    throw new Error('Lot number must be 1–64 characters using letters, digits, ".", "/", "-" or "_".');
  }
  return lot;
}

export function requireName(value: string, label: string): string {
  const name = trimmed(value);
  if (name.length === 0 || name.length > 128) {
    throw new Error(`${label} must be 1–128 characters.`);
  }
  return name;
}

export function requireText(value: string, label: string, maxLength: number, required = true): string {
  const text = trimmed(value);
  if (required && text.length === 0) throw new Error(`${label} is required.`);
  if (text.length > maxLength) throw new Error(`${label} must be at most ${maxLength} characters.`);
  return text;
}

export function requirePositiveInteger(value: number | string, label: string): number {
  const parsed = typeof value === "number" ? value : Number(trimmed(value));
  if (!Number.isSafeInteger(parsed) || parsed <= 0) {
    throw new Error(`${label} must be a positive whole number within the safe integer range.`);
  }
  return parsed;
}

export function requireNonNegativeInteger(value: number | string, label: string): number {
  const parsed = typeof value === "number" ? value : Number(trimmed(value));
  if (!Number.isSafeInteger(parsed) || parsed < 0) {
    throw new Error(`${label} must be a whole number of zero or more within the safe integer range.`);
  }
  return parsed;
}

export function requireAddress(value: string): string {
  const address = trimmed(value).toLowerCase();
  if (!ADDRESS_PATTERN.test(address)) {
    throw new Error("Wallet address must be a Gno address beginning with g1.");
  }
  return address;
}

export function requireOrganizationType(value: string): OrganizationType {
  if (value === "Manufacturer" || value === "Distributor" || value === "Pharmacy" || value === "Hospital") {
    return value;
  }
  throw new Error("Organization type must be Manufacturer, Distributor, Pharmacy or Hospital.");
}

export function requireSeverity(value: string): RecallSeverity {
  if (value === "Low" || value === "Medium" || value === "High" || value === "Critical") return value;
  throw new Error("Severity must be Low, Medium, High or Critical.");
}

function call(context: WriteContext, func: string, args: string[]): AdenaContractMessage {
  return buildRealmCallMessage({
    caller: context.caller,
    realmPath: context.realmPath,
    func,
    args,
  });
}

// ---- Organizations ----

export interface RegisterOrganizationInput {
  id: string;
  name: string;
  type: string;
  wallet: string;
}

export function buildRegisterOrganizationMessage(
  context: WriteContext,
  input: RegisterOrganizationInput,
): AdenaContractMessage {
  return call(context, "RegisterOrganization", [
    requireId(input.id, "Organization ID"),
    requireName(input.name, "Organization name"),
    requireOrganizationType(input.type),
    requireAddress(input.wallet),
  ]);
}

export function buildApproveOrganizationMessage(
  context: WriteContext,
  organizationId: string,
): AdenaContractMessage {
  return call(context, "ApproveOrganization", [requireId(organizationId, "Organization ID")]);
}

export function buildSuspendOrganizationMessage(
  context: WriteContext,
  organizationId: string,
): AdenaContractMessage {
  return call(context, "SuspendOrganization", [requireId(organizationId, "Organization ID")]);
}

export function buildReactivateOrganizationMessage(
  context: WriteContext,
  organizationId: string,
): AdenaContractMessage {
  return call(context, "ReactivateOrganization", [requireId(organizationId, "Organization ID")]);
}

// ---- Products and batches ----

export interface RegisterProductInput {
  id: string;
  name: string;
  code: string;
  description: string;
  manufacturerId: string;
}

export function buildRegisterProductMessage(
  context: WriteContext,
  input: RegisterProductInput,
): AdenaContractMessage {
  return call(context, "RegisterProduct", [
    requireId(input.id, "Product ID"),
    requireName(input.name, "Product name"),
    requireCode(input.code),
    requireText(input.description, "Product description", 512, false),
    requireId(input.manufacturerId, "Manufacturer ID"),
  ]);
}

export interface RegisterBatchWriteInput {
  id: string;
  productId: string;
  lotNumber: string;
  manufactureDate: string;
  expiryDate: string;
  quantity: number | string;
}

export function buildRegisterBatchWriteMessage(
  context: WriteContext,
  input: RegisterBatchWriteInput,
): AdenaContractMessage {
  // `isCalendarDate` is shared with the existing registration screen and
  // rejects both impossible days and round-tripped date objects.
  if (!isCalendarDate(input.manufactureDate)) {
    throw new Error("Manufacture date must be a real date in YYYY-MM-DD form.");
  }
  if (!isCalendarDate(input.expiryDate)) {
    throw new Error("Expiry date must be a real date in YYYY-MM-DD form.");
  }
  return call(context, "RegisterBatch", [
    requireId(input.id, "Batch ID"),
    requireId(input.productId, "Product ID"),
    requireLot(input.lotNumber),
    input.manufactureDate,
    input.expiryDate,
    String(requirePositiveInteger(input.quantity, "Initial quantity")),
  ]);
}

// ---- Transfers ----

export interface InitiateTransferInput {
  id: string;
  batchId: string;
  senderId: string;
  recipientId: string;
  quantity: number | string;
}

export function buildInitiateTransferMessage(
  context: WriteContext,
  input: InitiateTransferInput,
): AdenaContractMessage {
  return call(context, "InitiateTransfer", [
    requireId(input.id, "Transfer ID"),
    requireId(input.batchId, "Batch ID"),
    requireId(input.senderId, "Sender ID"),
    requireId(input.recipientId, "Recipient ID"),
    String(requirePositiveInteger(input.quantity, "Transfer quantity")),
  ]);
}

export function buildAcceptTransferMessage(context: WriteContext, transferId: string): AdenaContractMessage {
  return call(context, "AcceptTransfer", [requireId(transferId, "Transfer ID")]);
}

export function buildRejectTransferMessage(context: WriteContext, transferId: string): AdenaContractMessage {
  return call(context, "RejectTransfer", [requireId(transferId, "Transfer ID")]);
}

export function buildCancelTransferMessage(context: WriteContext, transferId: string): AdenaContractMessage {
  return call(context, "CancelTransfer", [requireId(transferId, "Transfer ID")]);
}

// ---- Recalls ----

export interface IssueRecallInput {
  id: string;
  batchId: string;
  reason: string;
  severity: string;
}

export function buildIssueRecallMessage(context: WriteContext, input: IssueRecallInput): AdenaContractMessage {
  return call(context, "IssueRecall", [
    requireId(input.id, "Recall ID"),
    requireId(input.batchId, "Batch ID"),
    requireText(input.reason, "Recall reason", 512),
    requireSeverity(input.severity),
  ]);
}

export function buildClearRecallMessage(context: WriteContext, recallId: string): AdenaContractMessage {
  return call(context, "ClearRecall", [requireId(recallId, "Recall ID")]);
}

export function buildResolveRecalledTransferMessage(
  context: WriteContext,
  transferId: string,
): AdenaContractMessage {
  return call(context, "ResolveRecalledTransfer", [requireId(transferId, "Transfer ID")]);
}

export function buildAcknowledgeRecallMessage(context: WriteContext, recallId: string): AdenaContractMessage {
  return call(context, "AcknowledgeRecall", [requireId(recallId, "Recall ID")]);
}

export interface SubmitRecallResponseInput {
  recallId: string;
  quarantined: number | string;
  dispensedBeforeRecall: number | string;
  damaged: number | string;
  returned: number | string;
}

export function buildSubmitRecallResponseMessage(
  context: WriteContext,
  input: SubmitRecallResponseInput,
): AdenaContractMessage {
  return call(context, "SubmitRecallResponse", [
    requireId(input.recallId, "Recall ID"),
    String(requireNonNegativeInteger(input.quarantined, "Quarantined quantity")),
    String(requireNonNegativeInteger(input.dispensedBeforeRecall, "Dispensed before recall quantity")),
    String(requireNonNegativeInteger(input.damaged, "Damaged quantity")),
    String(requireNonNegativeInteger(input.returned, "Returned quantity")),
  ]);
}
