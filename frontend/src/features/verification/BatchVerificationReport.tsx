import {
  CalendarClock,
  Factory,
  FlaskConical,
  Hash,
  Info,
  Package,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyId } from "@/components/ui/CopyId";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { DataTable } from "@/components/ui/Table";
import { SeverityStatusBadge, RecallStatusBadge } from "@/features/shared/StatusBadges";
import { formatCalendarDate, formatTimestamp, shortenAddress } from "@/lib/utils/format";
import type { Batch, BatchVerification, Product, RecallSummary } from "@/lib/types/medrelay";

export function BatchVerificationReport({
  record,
  batch,
  product,
}: {
  record: BatchVerification;
  batch?: Batch | null;
  product?: Product | null;
}) {
  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex flex-wrap items-start justify-between gap-3">
          <div>
            <p className="text-caption text-mr-text-muted">Public ledger record</p>
            <CardTitle className="mt-1 flex flex-wrap items-center gap-2">
              <ShieldCheck aria-hidden className="size-5 text-mr-success" />
              Batch {record.batchId}
            </CardTitle>
            <p className="mt-1 text-sm text-mr-text-muted">
              Read from <code className="font-mono">GetBatchVerification</code>. No wallet required.
            </p>
          </div>
          <div className="flex flex-wrap gap-2">
            {record.recalled ? (
              <Badge tone="danger" icon={<ShieldAlert aria-hidden className="size-3" />}>
                Recalled
              </Badge>
            ) : null}
            {record.expired ? <Badge tone="warning">Expired</Badge> : null}
            {!record.recalled && !record.expired ? (
              <Badge tone="success">Valid — no active recall, in date</Badge>
            ) : null}
          </div>
        </CardHeader>
        <CardContent className="space-y-5">
          <DefinitionList
            items={[
              { label: "Product", value: record.productName || "—" },
              { label: "Product ID", value: record.productId || "—", mono: true },
              { label: "Manufacturer", value: record.manufacturerName || record.manufacturerId || "—" },
              { label: "Manufacturer ID", value: record.manufacturerId || "—", mono: true },
              { label: "Lot number", value: record.lotNumber || "—", mono: true },
              { label: "Initial quantity", value: record.initialQuantity.toLocaleString("en-US") },
              { label: "Manufacture date", value: formatCalendarDate(record.manufactureDate) },
              { label: "Expiry date", value: formatCalendarDate(record.expiryDate) },
            ]}
          />
          <div className="flex flex-wrap items-center gap-3 border-t border-mr-border pt-4">
            <CopyId value={record.batchId} label="Batch ID" />
            <span className="text-xs text-mr-text-muted">
              Expiry is reported by the realm at read time, using its own UTC clock.
            </span>
          </div>
        </CardContent>
      </Card>

      {record.recalled ? (
        <Card className="border-mr-danger/30">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-mr-danger">
              <ShieldAlert aria-hidden className="size-5" />
              Active recall {record.activeRecallId}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DefinitionList
              items={[
                {
                  label: "Severity",
                  value: <SeverityStatusBadge severity={record.recallSeverity} />,
                },
                { label: "Issued by", value: shortenAddress(record.recallIssuedBy), mono: true },
                { label: "Issued at", value: formatTimestamp(record.recallIssuedAt) },
                { label: "Reason", value: record.recallReason || "—" },
              ]}
            />
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardContent className="flex items-start gap-3 text-sm">
            <ShieldCheck aria-hidden className="mt-0.5 size-5 shrink-0 text-mr-success" />
            <div>
              <p className="font-medium text-mr-text">No active recall for this batch.</p>
              <p className="mt-1 text-mr-text-muted">
                The realm reports no recall in the Active state. Cleared recalls remain in the
                history below.
              </p>
            </div>
          </CardContent>
        </Card>
      )}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FlaskConical aria-hidden className="size-5 text-mr-text-muted" />
            Public recall history ({record.recallHistory.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable<RecallSummary>
            columns={[
              {
                key: "recall",
                header: "Recall",
                render: (recall) => <span className="font-mono text-xs">{recall.recallId}</span>,
              },
              {
                key: "severity",
                header: "Severity",
                render: (recall) => <SeverityStatusBadge severity={recall.severity} />,
              },
              {
                key: "status",
                header: "Status",
                render: (recall) => <RecallStatusBadge status={recall.status} />,
              },
              {
                key: "issued",
                header: "Issued",
                render: (recall) => <span className="whitespace-nowrap">{formatTimestamp(recall.issuedAt)}</span>,
              },
              {
                key: "cleared",
                header: "Cleared",
                render: (recall) => <span className="whitespace-nowrap">{recall.clearedAt ? formatTimestamp(recall.clearedAt) : "—"}</span>,
              },
              { key: "reason", header: "Reason", render: (recall) => <span className="text-sm">{recall.reason}</span> },
            ]}
            data={record.recallHistory}
            keyExtractor={(recall) => recall.recallId}
            emptyTitle="No recall has ever been issued for this batch."
          />
        </CardContent>
      </Card>

      {product ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Info aria-hidden className="size-5 text-mr-text-muted" />
              Product record
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DefinitionList
              items={[
                { label: "Product code", value: product.code, mono: true },
                { label: "Description", value: product.description || "—" },
                { label: "Status", value: product.status },
                { label: "Registered at", value: formatTimestamp(product.registeredAt) },
              ]}
            />
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Hash aria-hidden className="size-5 text-mr-text-muted" />
            Provenance
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          <DefinitionList
            items={[
              { label: "Batch ID", value: record.batchId, mono: true },
              { label: "Registered at", value: batch ? formatTimestamp(batch.registeredAt) : "Unavailable" },
              { label: "Registered by", value: batch ? shortenAddress(batch.registeredBy) : "Unavailable", mono: true },
              { label: "Product ID", value: record.productId, mono: true },
              { label: "Manufacturer ID", value: record.manufacturerId, mono: true },
            ]}
          />
          <div className="grid gap-3 text-xs sm:grid-cols-3">
            <div className="rounded-md border border-mr-border bg-mr-surface p-3">
              <p className="flex items-center gap-1 font-medium text-mr-text">
                <Package aria-hidden className="size-3.5" /> Ledger fact
              </p>
              <p className="mt-1 text-mr-text-muted">Registered by a transaction and read back from the realm.</p>
            </div>
            <div className="rounded-md border border-mr-border bg-mr-surface p-3">
              <p className="flex items-center gap-1 font-medium text-mr-text">
                <Factory aria-hidden className="size-3.5" /> Manufacturer claim
              </p>
              <p className="mt-1 text-mr-text-muted">Names, lot, and dates are entered by the manufacturer, not verified by the realm.</p>
            </div>
            <div className="rounded-md border border-mr-border bg-mr-surface p-3">
              <p className="flex items-center gap-1 font-medium text-mr-text">
                <CalendarClock aria-hidden className="size-3.5" /> Physical world
              </p>
              <p className="mt-1 text-mr-text-muted">A matching record does not prove a physical package is genuine or unaltered.</p>
            </div>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
