import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { CopyId } from "@/components/ui/CopyId";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { RecallStatusBadge, SeverityStatusBadge } from "@/features/shared/StatusBadges";
import { formatTimestamp, shortenAddress } from "@/lib/utils/format";
import type { Batch, Recall } from "@/lib/types/medrelay";

/** Public facts of one recall. Callers add their own actions below the record. */
export function RecallFactsCard({
  recall,
  batch,
  children,
}: {
  recall: Recall;
  batch?: Batch | null;
  children?: React.ReactNode;
}) {
  const active = recall.status === "Active";

  return (
    <section
      className={cn(
        "overflow-hidden rounded-xl border bg-mr-surface",
        active ? "border-mr-danger/30" : "border-mr-border"
      )}
    >
      <header className="flex flex-col gap-4 border-b border-mr-border px-5 py-5 sm:flex-row sm:items-start sm:justify-between">
        <div className="min-w-0">
          <p className="text-caption text-mr-text-subtle">Recall record</p>
          <h2 className="mt-1.5 flex items-center gap-2 font-display text-[21px] font-semibold tracking-[-0.02em] text-mr-text">
            <AlertTriangle
              className={active ? "h-4 w-4 text-mr-danger" : "h-4 w-4 text-mr-text-subtle"}
              aria-hidden="true"
            />
            <span className="break-all">{recall.recallId}</span>
          </h2>
          <p className="mt-1.5 text-[13px] text-mr-text-muted">
            Batch{" "}
            <Link
              href={`/verify/${encodeURIComponent(recall.batchId)}`}
              className="font-mono text-mr-text underline-offset-4 hover:underline"
            >
              {recall.batchId}
            </Link>
            {batch ? ` · lot ${batch.lotNumber}` : ""}
          </p>
        </div>
        <div className="flex flex-none flex-wrap gap-2">
          <RecallStatusBadge status={recall.status} />
          <SeverityStatusBadge severity={recall.severity} />
        </div>
      </header>

      <div className="space-y-4 px-5 py-5">
        <DefinitionList
          items={[
            { label: "Reason", value: recall.reason || "—" },
            { label: "Issued by", value: shortenAddress(recall.issuedBy), mono: true },
            { label: "Issued at", value: formatTimestamp(recall.issuedAt) },
            ...(recall.clearedAt
              ? [{ label: "Cleared at", value: formatTimestamp(recall.clearedAt) }]
              : []),
            ...(recall.clearedBy
              ? [{ label: "Cleared by", value: shortenAddress(recall.clearedBy), mono: true }]
              : []),
          ]}
        />
        <div className="flex flex-wrap items-center gap-x-6 gap-y-2 border-t border-mr-border pt-4">
          <CopyId value={recall.recallId} label="Recall ID" />
          <CopyId value={recall.batchId} label="Batch ID" />
        </div>
        {children}
      </div>
    </section>
  );
}
