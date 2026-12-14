import {
  Building2,
  Check,
  CircleSlash,
  Factory,
  FlaskConical,
  Package,
  ShieldAlert,
  ShieldCheck,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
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
  const valid = !record.recalled && !record.expired;

  return (
    <div className="space-y-10">
      {/* The record itself */}
      <section className="overflow-hidden rounded-2xl border border-mr-border bg-mr-surface">
        <div className="flex flex-col gap-5 border-b border-mr-border px-5 py-6 sm:flex-row sm:items-start sm:justify-between sm:px-7">
          <div className="min-w-0">
            <p className="text-caption text-mr-text-subtle">Public ledger record</p>
            <h2 className="mt-2 font-display text-[26px] font-semibold leading-tight tracking-[-0.025em] text-mr-text text-balance">
              {record.productName || `Batch ${record.batchId}`}
            </h2>
            <p className="mt-1.5 break-all font-mono text-[12.5px] text-mr-text-muted">
              {record.batchId}
            </p>
          </div>
          <div className="flex flex-none flex-wrap gap-2">
            {record.recalled ? (
              <Badge tone="danger" icon={<ShieldAlert className="h-3 w-3" />} dot>
                Recalled
              </Badge>
            ) : null}
            {record.expired ? (
              <Badge tone="warning" dot>
                Expired
              </Badge>
            ) : null}
            {valid ? (
              <Badge tone="success" icon={<Check className="h-3 w-3" />} dot>
                In date, no active recall
              </Badge>
            ) : null}
          </div>
        </div>

        <dl className="grid grid-cols-2 gap-x-6 gap-y-5 px-5 py-6 sm:grid-cols-4 sm:px-7">
          {[
            ["Manufacturer", record.manufacturerName || record.manufacturerId || "—", false],
            ["Lot number", record.lotNumber || "—", true],
            ["Manufactured", formatCalendarDate(record.manufactureDate), true],
            ["Expires", formatCalendarDate(record.expiryDate), true],
          ].map(([label, value, mono]) => (
            <div key={String(label)} className="min-w-0">
              <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-mr-text-subtle">
                {label}
              </dt>
              <dd
                className={
                  mono
                    ? "mt-1 break-words font-mono text-[12.5px] text-mr-text"
                    : "mt-1 break-words text-[13.5px] text-mr-text"
                }
              >
                {value}
              </dd>
            </div>
          ))}
        </dl>

        <div className="grid gap-8 border-t border-mr-border px-5 py-6 sm:px-7 lg:grid-cols-[1.35fr_1fr]">
          <div>
            <p className="text-caption text-mr-text-subtle">Identity</p>
            <div className="mt-2">
              <DefinitionList
                items={[
                  { label: "Product", value: record.productName || "—" },
                  { label: "Product ID", value: record.productId || "—", mono: true },
                  { label: "Manufacturer", value: record.manufacturerName || "—" },
                  { label: "Manufacturer ID", value: record.manufacturerId || "—", mono: true },
                  {
                    label: "Initial quantity",
                    value: `${record.initialQuantity.toLocaleString("en-US")} units`,
                  },
                ]}
              />
            </div>
          </div>

          <div>
            <p className="text-caption text-mr-text-subtle">Record source</p>
            <div className="mt-2 space-y-3 rounded-lg bg-mr-canvas/60 p-4">
              <CopyId value={record.batchId} label="Batch ID" />
              <p className="text-[12px] leading-relaxed text-mr-text-muted">
                Read from <span className="font-mono text-mr-text">GetBatchVerification</span>. Expiry
                is reported by the realm at read time, using its own UTC clock.
              </p>
            </div>
          </div>
        </div>
      </section>

      {/* Recall state */}
      {record.recalled ? (
        <section
          className="rounded-xl border border-mr-danger/25 bg-mr-danger-soft/40 px-5 py-5 sm:px-6"
          aria-labelledby="active-recall"
        >
          <div className="flex flex-wrap items-start justify-between gap-3">
            <div className="flex items-start gap-3">
              <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-mr-surface text-mr-danger">
                <ShieldAlert className="h-4 w-4" aria-hidden="true" />
              </span>
              <div>
                <h2 id="active-recall" className="text-[15px] font-medium text-mr-text">
                  Active recall
                </h2>
                <p className="mt-0.5 break-all font-mono text-[12px] text-mr-text-muted">
                  {record.activeRecallId}
                </p>
              </div>
            </div>
            <SeverityStatusBadge severity={record.recallSeverity} />
          </div>

          <div className="mt-4">
            <DefinitionList
              items={[
                { label: "Issued by", value: shortenAddress(record.recallIssuedBy), mono: true },
                { label: "Issued at", value: formatTimestamp(record.recallIssuedAt) },
                { label: "Reason", value: record.recallReason || "—" },
              ]}
            />
          </div>
        </section>
      ) : (
        <section className="flex items-start gap-3 rounded-xl border border-mr-border bg-mr-surface px-5 py-5 sm:px-6">
          <span className="flex h-9 w-9 flex-none items-center justify-center rounded-full bg-mr-success-soft text-mr-success">
            <ShieldCheck className="h-4 w-4" aria-hidden="true" />
          </span>
          <div>
            <p className="text-[14px] font-medium text-mr-text">No active recall for this batch.</p>
            <p className="mt-1 max-w-2xl text-[13px] leading-relaxed text-mr-text-muted">
              The realm reports no recall in the Active state. Cleared recalls, if any, remain in the
              public history below.
            </p>
          </div>
        </section>
      )}

      {/* History */}
      <section aria-labelledby="recall-history">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="recall-history"
            className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.015em] text-mr-text"
          >
            <FlaskConical className="h-4 w-4 text-mr-text-subtle" aria-hidden="true" />
            Recall history
          </h2>
          <span className="font-mono text-[12px] text-mr-text-subtle">
            {record.recallHistory.length} record{record.recallHistory.length === 1 ? "" : "s"}
          </span>
        </div>
        <DataTable<RecallSummary>
          columns={[
            {
              key: "recall",
              header: "Recall",
              render: (recall) => <span className="font-mono text-[12px]">{recall.recallId}</span>,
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
              render: (recall) => (
                <span className="whitespace-nowrap">{formatTimestamp(recall.issuedAt)}</span>
              ),
            },
            {
              key: "cleared",
              header: "Cleared",
              render: (recall) => (
                <span className="whitespace-nowrap">
                  {recall.clearedAt ? formatTimestamp(recall.clearedAt) : "—"}
                </span>
              ),
            },
            {
              key: "reason",
              header: "Reason",
              render: (recall) => <span className="text-[13px]">{recall.reason}</span>,
            },
          ]}
          data={record.recallHistory}
          keyExtractor={(recall) => recall.recallId}
          emptyTitle="No recall has ever been issued for this batch."
          emptyDescription="The realm returns an empty history for this batch."
        />
      </section>

      {/* Supporting detail */}
      <div className="grid gap-8 lg:grid-cols-2">
        <section aria-labelledby="product-record">
          <h2
            id="product-record"
            className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.015em] text-mr-text"
          >
            <Package className="h-4 w-4 text-mr-text-subtle" aria-hidden="true" />
            Product record
          </h2>
          {product ? (
            <div className="mt-3">
              <DefinitionList
                items={[
                  { label: "Product code", value: product.code, mono: true },
                  { label: "Description", value: product.description || "—" },
                  { label: "Status", value: product.status },
                  { label: "Registered at", value: formatTimestamp(product.registeredAt) },
                ]}
              />
            </div>
          ) : (
            <div className="mt-3 flex items-start gap-2.5 rounded-lg border border-dashed border-mr-border px-4 py-4">
              <CircleSlash className="mt-0.5 h-4 w-4 flex-none text-mr-text-subtle" aria-hidden="true" />
              <p className="text-[12.5px] leading-relaxed text-mr-text-muted">
                The associated product record could not be read. The batch record above is still the
                realm&apos;s answer for this batch ID.
              </p>
            </div>
          )}
        </section>

        <section aria-labelledby="provenance">
          <h2
            id="provenance"
            className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.015em] text-mr-text"
          >
            <Building2 className="h-4 w-4 text-mr-text-subtle" aria-hidden="true" />
            Provenance
          </h2>
          <div className="mt-3">
            <DefinitionList
              items={[
                { label: "Batch ID", value: record.batchId, mono: true },
                { label: "Registered at", value: batch ? formatTimestamp(batch.registeredAt) : "Unavailable" },
                { label: "Registered by", value: batch ? shortenAddress(batch.registeredBy) : "Unavailable", mono: true },
                { label: "Product ID", value: record.productId, mono: true },
                { label: "Manufacturer ID", value: record.manufacturerId, mono: true },
              ]}
            />
          </div>

          <dl className="mt-4 divide-y divide-mr-border border-y border-mr-border">
            {[
              {
                icon: Package,
                label: "Ledger fact",
                body: "Registered by a transaction and read back from the realm.",
              },
              {
                icon: Factory,
                label: "Manufacturer claim",
                body: "Names, lot and dates are entered by the manufacturer; the realm does not verify them.",
              },
              {
                icon: ShieldAlert,
                label: "Outside the ledger",
                body: "A matching record does not prove a physical package is genuine or unaltered.",
              },
            ].map((row) => {
              const Icon = row.icon;
              return (
                <div key={row.label} className="flex items-start gap-3 py-3">
                  <Icon className="mt-0.5 h-4 w-4 flex-none text-mr-text-subtle" aria-hidden="true" />
                  <div>
                    <dt className="text-[12.5px] font-medium text-mr-text">{row.label}</dt>
                    <dd className="mt-0.5 text-[12px] leading-relaxed text-mr-text-muted">{row.body}</dd>
                  </div>
                </div>
              );
            })}
          </dl>
        </section>
      </div>
    </div>
  );
}
