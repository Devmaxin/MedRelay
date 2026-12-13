/**
 * Domain types mirroring the public record shapes of the MedRelay realm.
 *
 * Field order and names are the realm's; the values here are camelCased for
 * JavaScript. Anything not listed is either not public (regulator-only reads
 * such as ListRecallAcknowledgements) or not part of the read surface.
 *
 * Dates are ISO-8601 strings in UTC, or `null` for the realm's zero time.
 */

export type OrganizationType = "Manufacturer" | "Distributor" | "Pharmacy" | "Hospital";

export type OrganizationStatus = "Pending" | "Active" | "Suspended";

export interface Organization {
  id: string;
  name: string;
  type: OrganizationType;
  /** Gno address of the organization's wallet, e.g. `g1...`. */
  wallet: string;
  status: OrganizationStatus;
  registeredAt: string | null;
  registeredBy: string;
}

export type ProductStatus = "Registered";

export interface Product {
  id: string;
  name: string;
  code: string;
  description: string;
  manufacturerId: string;
  status: ProductStatus;
  registeredAt: string | null;
  registeredBy: string;
}

export interface Batch {
  id: string;
  productId: string;
  manufacturerId: string;
  lotNumber: string;
  manufactureDate: string | null;
  expiryDate: string | null;
  /** Whole units registered when the batch entered the ledger. */
  initialQuantity: number;
  recalled: boolean;
  registeredAt: string | null;
  registeredBy: string;
}

export type RecallStatus = "Active" | "Cleared";

export type RecallSeverity = "Low" | "Medium" | "High" | "Critical";

/** Public projection of a recall, as embedded in batch verification data. */
export interface RecallSummary {
  recallId: string;
  reason: string;
  severity: RecallSeverity;
  status: RecallStatus;
  issuedAt: string | null;
  issuedBy: string;
  clearedAt: string | null;
  clearedBy: string;
}

export interface Recall extends RecallSummary {
  batchId: string;
}

/**
 * Public batch verification record.
 *
 * Contains only public recall facts. Acknowledgement and response data
 * (`ListRecallAcknowledgements`, `ListRecallResponses`, `ListRecallAudit`) are
 * regulator-only realm functions and are deliberately absent here.
 */
export interface BatchVerification {
  batchId: string;
  productId: string;
  productName: string;
  manufacturerId: string;
  manufacturerName: string;
  lotNumber: string;
  manufactureDate: string | null;
  expiryDate: string | null;
  initialQuantity: number;
  recalled: boolean;
  expired: boolean;
  activeRecallId: string;
  recallReason: string;
  recallSeverity: RecallSeverity;
  recallIssuedAt: string | null;
  recallIssuedBy: string;
  recallHistory: RecallSummary[];
}

// ---- New types for the expanded public read surface ----

export type TransferStatus = "Pending" | "Accepted" | "Rejected" | "Cancelled";

export interface InventoryPosition {
  organizationId: string;
  batchId: string;
  available: number;
  reserved: number;
}

export type AuditAction =
  | "TransferInitiated"
  | "TransferAccepted"
  | "TransferRejected"
  | "TransferCancelled"
  | "TransferRecallResolved"
  | "RecallIssued"
  | "RecallCleared"
  | "RecallAcknowledged"
  | "RecallResponseSubmitted";

export interface AuditRecord {
  transferId: string;
  recallId: string;
  action: AuditAction;
  organizationId: string;
  wallet: string;
  timestamp: string | null;
}

export interface Transfer {
  id: string;
  batchId: string;
  senderId: string;
  recipientId: string;
  quantity: number;
  status: TransferStatus;
  initiatedAt: string | null;
  initiatedBy: string;
  acceptedAt: string | null;
  acceptedBy: string;
  rejectedAt: string | null;
  rejectedBy: string;
  cancelledAt: string | null;
  cancelledBy: string;
}

export interface RecallAcknowledgement {
  recallId: string;
  organizationId: string;
  wallet: string;
  acknowledgedAt: string | null;
}

export interface RecallResponse {
  recallId: string;
  organizationId: string;
  wallet: string;
  ledgerHolding: number;
  quarantined: number;
  dispensedBeforeRecall: number;
  damaged: number;
  returned: number;
  unreconciled: number;
  submittedAt: string | null;
}

/**
 * RecallOversight is the public accountability record for a recall: the recall
 * itself plus every acknowledgement, response, and audit entry recorded against
 * it. It is a read projection, not stored state.
 */
export interface RecallOversight {
  recall: Recall;
  acknowledgements: RecallAcknowledgement[];
  responses: RecallResponse[];
  audit: AuditRecord[];
}

/**
 * Coverage report for derived data that traverses multiple reads.
 * Used when the frontend must combine several realm reads that have no
 * single-query equivalent (e.g., global recall index, organization-wide audit).
 */
export interface TraversalReport {
  generatedAt: string;
  complete: boolean;
  scanned: number;
  capped: boolean;
  failures: number;
  notes: string[];
}
