import Link from "next/link";
import { AlertTriangle } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyId } from "@/components/ui/CopyId";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { RecallStatusBadge, SeverityStatusBadge } from "@/features/shared/StatusBadges";
import { formatTimestamp, shortenAddress } from "@/lib/utils/format";
import type { Batch, Recall } from "@/lib/types/medrelay";

/** Public facts of one recall. Callers add their own actions below the card. */
export function RecallFactsCard({
  recall,
  batch,
  children,
}: {
  recall: Recall;
  batch?: Batch | null;
  children?: React.ReactNode;
}) {
  return (
    <Card className={recall.status === "Active" ? "border-mr-danger/30" : undefined}>
      <CardHeader className="flex flex-wrap items-start justify-between gap-3">
        <div>
          <p className="text-caption text-mr-text-muted">Recall</p>
          <CardTitle className="mt-1 flex items-center gap-2">
            <AlertTriangle aria-hidden className="size-5 text-mr-danger" />
            {recall.recallId}
          </CardTitle>
          <p className="mt-1 text-sm text-mr-text-muted">
            Batch{" "}
            <Link href={`/verify/${encodeURIComponent(recall.batchId)}`} className="font-mono text-mr-brand hover:underline">
              {recall.batchId}
            </Link>
            {batch ? ` · ${batch.lotNumber}` : ""}
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <RecallStatusBadge status={recall.status} />
          <SeverityStatusBadge severity={recall.severity} />
        </div>
      </CardHeader>
      <CardContent className="space-y-4">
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
        <div className="flex flex-wrap items-center gap-3 border-t border-mr-border pt-3">
          <CopyId value={recall.recallId} label="Recall ID" />
          <CopyId value={recall.batchId} label="Batch ID" />
        </div>
        {children}
      </CardContent>
    </Card>
  );
}
