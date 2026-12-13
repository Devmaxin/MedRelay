"use client";

import { cn } from "@/lib/utils/cn";
import { Badge } from "./badge";
import { formatTimestamp, shortenAddress } from "@/lib/utils/format";

interface AuditRecord {
  transferId: string;
  recallId: string;
  action: string;
  organizationId: string;
  wallet: string;
  timestamp: string | null;
}

interface AuditListProps {
  records: AuditRecord[];
  className?: string;
  emptyMessage?: string;
  showTransferId?: boolean;
  showRecallId?: boolean;
}

export function AuditList({ records, className, emptyMessage = "No audit records.", showTransferId = true, showRecallId = true }: AuditListProps) {
  if (records.length === 0) {
    return (
      <div className="text-center py-8 text-mr-text-muted">
        {emptyMessage}
      </div>
    );
  }

  return (
    <div className={cn("space-y-2", className)}>
      {records.map((record, i) => (
        <div key={i} className="flex flex-col sm:flex-row sm:items-center gap-3 p-3 rounded-lg border bg-mr-surface border-mr-border">
          <div className="flex-1 min-w-0">
            <div className="flex items-center gap-2 flex-wrap">
              <span className="text-sm font-medium text-mr-text">{record.action}</span>
              <Badge tone={
                record.action.includes("Recall") ? "danger" :
                record.action.includes("Accepted") ? "success" :
                record.action.includes("Rejected") ? "danger" :
                record.action.includes("Cancelled") ? "neutral" :
                record.action.includes("Initiated") ? "warning" :
                record.action.includes("Resolved") ? "info" : "neutral"
              }>
                {record.action}
              </Badge>
            </div>
            <div className="flex flex-wrap gap-4 text-sm text-mr-text-muted mt-1">
              {record.transferId && <span className="font-mono truncate">Transfer: {record.transferId}</span>}
              {record.recallId && <span className="font-mono truncate">Recall: {record.recallId}</span>}
              <span className="font-mono truncate">Org: {record.organizationId}</span>
              <span className="font-mono truncate">Wallet: {record.wallet.slice(0, 8)}…{record.wallet.slice(-4)}</span>
              <span>{record.timestamp ? new Date(record.timestamp).toISOString().replace("T", " ").replace("Z", " UTC") : "—"}</span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}

export function AuditTimeline({ records, className }: { records: AuditRecord[]; className?: string }) {
  if (records.length === 0) {
    return (
      <div className="text-center py-8 text-mr-text-muted">
        No audit records.
      </div>
    );
  }

  return (
    <div className={cn("relative pl-4 border-l border-mr-border", className)}>
      {records.map((record, i) => (
        <div key={i} className="relative pb-6 last:pb-0">
          <div className="absolute left-[-14px] top-0 w-3 h-3 rounded-full bg-mr-brand-strong border-2 border-mr-surface" />
          <div className="ml-4">
            <div className="flex items-center gap-2 mb-1">
              <span className="text-sm font-medium text-mr-text">{record.action}</span>
              <span className="text-xs text-mr-text-muted font-mono">
                {record.timestamp ? new Date(record.timestamp).toISOString().replace("T", " ").replace("Z", " UTC") : "—"}
              </span>
            </div>
            <div className="flex flex-wrap gap-2 text-xs text-mr-text-muted">
              {record.transferId && <span>Transfer: <span className="font-mono">{record.transferId}</span></span>}
              {record.recallId && <span>Recall: <span className="font-mono">{record.recallId}</span></span>}
              <span>Org: <span className="font-mono">{record.organizationId}</span></span>
              <span>Wallet: <span className="font-mono">{record.wallet.slice(0, 8)}…{record.wallet.slice(-4)}</span></span>
            </div>
          </div>
        </div>
      ))}
    </div>
  );
}