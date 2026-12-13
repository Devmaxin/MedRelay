"use client";

import { Badge, type BadgeTone } from "@/components/ui/badge";
import type {
  OrganizationStatus,
  ProductStatus,
  RecallSeverity,
  RecallStatus,
  TransferStatus,
} from "@/lib/types/medrelay";

const orgTones: Record<OrganizationStatus, BadgeTone> = {
  Pending: "warning",
  Active: "success",
  Suspended: "danger",
};

export function OrganizationStatusBadge({ status }: { status: OrganizationStatus }) {
  return <Badge tone={orgTones[status]}>{status}</Badge>;
}

export function ProductStatusBadge({ status }: { status: ProductStatus }) {
  return (
    <Badge tone={status === "Registered" ? "success" : "neutral"}>
      {status === "Registered" ? "Registered" : status}
    </Badge>
  );
}

const transferTones: Record<TransferStatus, BadgeTone> = {
  Pending: "warning",
  Accepted: "success",
  Rejected: "danger",
  Cancelled: "neutral",
};

export function TransferStatusBadge({ status }: { status: TransferStatus }) {
  return <Badge tone={transferTones[status]}>{status}</Badge>;
}

const recallTones: Record<RecallStatus, BadgeTone> = {
  Active: "danger",
  Cleared: "neutral",
};

export function RecallStatusBadge({ status }: { status: RecallStatus }) {
  return <Badge tone={recallTones[status]}>{status}</Badge>;
}

const severityTones: Record<RecallSeverity, BadgeTone> = {
  Low: "neutral",
  Medium: "warning",
  High: "danger",
  Critical: "danger",
};

export function SeverityStatusBadge({ severity }: { severity: RecallSeverity }) {
  return <Badge tone={severityTones[severity]}>{severity}</Badge>;
}

export function BatchStatusBadge({ recalled, expired }: { recalled: boolean; expired: boolean }) {
  if (recalled) return <Badge tone="danger">Recalled</Badge>;
  if (expired) return <Badge tone="warning">Expired</Badge>;
  return <Badge tone="success">Valid</Badge>;
}
