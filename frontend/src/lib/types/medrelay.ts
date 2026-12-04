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
