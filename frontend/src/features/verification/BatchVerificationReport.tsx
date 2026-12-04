import { CalendarClock, Factory, FlaskConical, Hash, Package, ShieldAlert, ShieldCheck } from "lucide-react";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { formatCalendarDate, formatTimestamp, shortenAddress } from "@/lib/utils/format";
import type { BatchVerification, RecallSummary } from "@/lib/types/medrelay";

function severityTone(severity: RecallSummary["severity"]): BadgeTone {
  switch (severity) {
    case "Critical":
    case "High":
      return "danger";
    case "Medium":
      return "warning";
    default:
      return "neutral";
  }
}

function Field({ label, value, mono = false }: { label: string; value: string; mono?: boolean }) {
  return (
    <div>
      <dt className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">{label}</dt>
      <dd className={`mt-1 text-sm text-slate-900 dark:text-slate-100 ${mono ? "font-mono break-all" : ""}`}>
        {value}
      </dd>
    </div>
  );
}

export function BatchVerificationReport({ record }: { record: BatchVerification }) {
  const statusTone: BadgeTone = record.recalled ? "danger" : record.expired ? "warning" : "success";

  return (
    <div className="space-y-5">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck aria-hidden className="size-4 text-emerald-600" />
            Ledger record for batch {record.batchId}
          </CardTitle>
          <div className="flex flex-wrap gap-2">
            {record.recalled ? (
              <Badge tone="danger">
                <ShieldAlert aria-hidden className="size-3" /> Recalled
              </Badge>
            ) : null}
            {record.expired ? <Badge tone="warning">Expired</Badge> : null}
            {!record.recalled && !record.expired ? (
              <Badge tone="success">No active recall, in date</Badge>
            ) : null}
            <Badge tone={statusTone}>{record.batchId}</Badge>
          </div>
        </CardHeader>
        <CardContent>
          <dl className="grid gap-5 sm:grid-cols-2">
            <Field label="Product" value={record.productName || "—"} />
            <Field label="Product ID" value={record.productId || "—"} mono />
            <Field
              label="Manufacturer"
              value={record.manufacturerName || record.manufacturerId || "—"}
            />
            <Field label="Manufacturer ID" value={record.manufacturerId || "—"} mono />
            <div className="flex items-start gap-2">
              <Hash aria-hidden className="mt-4 size-4 shrink-0 text-slate-400" />
              <div className="flex-1">
                <Field label="Lot number" value={record.lotNumber || "—"} mono />
              </div>
            </div>
            <div className="flex items-start gap-2">
              <Package aria-hidden className="mt-4 size-4 shrink-0 text-slate-400" />
              <div className="flex-1">
                <Field label="Initial quantity" value={record.initialQuantity.toLocaleString("en-US")} />
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CalendarClock aria-hidden className="mt-4 size-4 shrink-0 text-slate-400" />
              <div className="flex-1">
                <Field label="Manufacture date" value={formatCalendarDate(record.manufactureDate)} />
              </div>
            </div>
            <div className="flex items-start gap-2">
              <CalendarClock aria-hidden className="mt-4 size-4 shrink-0 text-slate-400" />
              <div className="flex-1">
                <Field label="Expiry date" value={formatCalendarDate(record.expiryDate)} />
              </div>
            </div>
          </dl>
        </CardContent>
      </Card>

      {record.recalled ? (
        <Card className="border-red-200 dark:border-red-900/60">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-red-700 dark:text-red-300">
              <ShieldAlert aria-hidden className="size-4" />
              Active recall {record.activeRecallId}
            </CardTitle>
          </CardHeader>
          <CardContent>
            <dl className="grid gap-5 sm:grid-cols-2">
              <Field label="Severity" value={record.recallSeverity || "—"} />
              <Field label="Issued by" value={shortenAddress(record.recallIssuedBy)} mono />
              <Field label="Issued at" value={formatTimestamp(record.recallIssuedAt)} />
              <Field label="Reason" value={record.recallReason || "—"} />
            </dl>
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <FlaskConical aria-hidden className="size-4 text-slate-400" />
            Public recall history ({record.recallHistory.length})
          </CardTitle>
        </CardHeader>
        <CardContent>
          {record.recallHistory.length === 0 ? (
            <p className="text-sm text-slate-500 dark:text-slate-400">
              No recall has ever been issued for this batch.
            </p>
          ) : (
            <div className="overflow-x-auto">
              <table className="w-full text-left text-sm">
                <thead className="text-xs uppercase tracking-wide text-slate-500 dark:text-slate-400">
                  <tr>
                    <th className="py-2 pr-4 font-medium">Recall</th>
                    <th className="py-2 pr-4 font-medium">Severity</th>
                    <th className="py-2 pr-4 font-medium">Status</th>
                    <th className="py-2 pr-4 font-medium">Issued</th>
                    <th className="py-2 font-medium">Reason</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-slate-100 dark:divide-slate-800">
                  {record.recallHistory.map((recall) => (
                    <tr key={recall.recallId}>
                      <td className="py-2 pr-4 font-mono text-xs">{recall.recallId}</td>
                      <td className="py-2 pr-4">
                        <Badge tone={severityTone(recall.severity)}>{recall.severity}</Badge>
                      </td>
                      <td className="py-2 pr-4">
                        <Badge tone={recall.status === "Active" ? "danger" : "neutral"}>{recall.status}</Badge>
                      </td>
                      <td className="py-2 pr-4 whitespace-nowrap">{formatTimestamp(recall.issuedAt)}</td>
                      <td className="py-2">{recall.reason}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </CardContent>
      </Card>

      <p className="flex items-start gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Factory aria-hidden className="mt-0.5 size-3.5 shrink-0" />
        These are facts recorded by the manufacturer and the regulator on the Gno ledger. A matching
        record shows what the ledger holds for this batch ID; it is not a proof that a physical
        package is genuine or unaltered.
      </p>
    </div>
  );
}
