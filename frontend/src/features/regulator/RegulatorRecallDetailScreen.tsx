"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, RotateCcw, ShieldCheck } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyId } from "@/components/ui/CopyId";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { DataTable } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { ActionButton } from "@/features/shared/ActionButton";
import { LoadingPanel, Notice, ProvenanceLegend } from "@/features/shared/PageState";
import { ReadFailure, NotFoundPanel } from "@/features/shared/ReadFailure";
import { TraversalNotice } from "@/features/shared/TraversalNotice";
import { RecallStatusBadge, SeverityStatusBadge, TransferStatusBadge } from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { buildClearRecallMessage } from "@/features/blockchain/writes";
import { loadAllTransfers, type AllTransfers } from "@/lib/gno/derived";
import type { MedRelayReader, ReadResult } from "@/lib/gno/adapter";
import type {
  BatchVerification,
  Organization,
  Recall,
  RecallAcknowledgement,
  RecallOversight,
  RecallResponse,
  AuditRecord,
  Transfer,
} from "@/lib/types/medrelay";
import { formatCalendarDate, formatTimestamp } from "@/lib/utils/format";

interface RecallDetail {
  recall: ReadResult<Recall>;
  verification: ReadResult<BatchVerification> | null;
  oversight: ReadResult<RecallOversight>;
  organizations: ReadResult<Organization[]> | null;
  transfers: AllTransfers | null;
}

async function loadRecall(reader: MedRelayReader, recallId: string): Promise<RecallDetail> {
  const recall = await reader.getRecall(recallId);
  if (recall.status !== "ok") {
    return { recall, verification: null, oversight: { status: "not_found" }, organizations: null, transfers: null };
  }

  const [verification, oversight, organizations] = await Promise.all([
    reader.getBatchVerification(recall.value.batchId),
    reader.getRecallOversight(recall.value.recallId),
    reader.listOrganizations(),
  ]);

  const transfers = organizations.status === "ok" ? await loadAllTransfers(reader, organizations.value) : null;

  return { recall, verification, oversight, organizations, transfers };
}

type Tab = "overview" | "acks" | "responses" | "audit" | "transfers";

export function RegulatorRecallDetailScreen({ recallId }: { recallId: string }) {
  const { reader, config } = useRealm();
  const resource = useResource(() => loadRecall(reader, recallId), recallId);
  const [tab, setTab] = useState<Tab>("overview");

  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return <ReadFailure result={{ status: "rpc_error", message: resource.state.message }} onRetry={resource.reload} />;
  }

  const detail = resource.state.data;
  if (detail.recall.status === "not_found") {
    return (
      <NotFoundPanel
        title={`No recall with ID “${recallId}” exists.`}
        description="Check the recall ID and the configured chain."
        actionLabel="Refresh"
        onAction={resource.reload}
      />
    );
  }
  if (detail.recall.status !== "ok") return <ReadFailure result={detail.recall} onRetry={resource.reload} />;

  const recall = detail.recall.value;
  const oversight = detail.oversight.status === "ok" ? detail.oversight.value : null;
  const verification = detail.verification && detail.verification.status === "ok" ? detail.verification.value : null;

  const nameById = new Map<string, Organization>();
  if (detail.organizations && detail.organizations.status === "ok") {
    for (const organization of detail.organizations.value) nameById.set(organization.id, organization);
  }

  const pendingTransfers =
    detail.transfers?.transfers.filter((transfer) => transfer.batchId === recall.batchId && transfer.status === "Pending") ?? [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-caption text-mr-text-muted">Recall oversight</p>
          <h1 className="mt-1 flex flex-wrap items-center gap-2 font-mono text-h1 text-mr-text">
            <AlertTriangle aria-hidden className="size-6 text-mr-danger" />
            {recall.recallId}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <RecallStatusBadge status={recall.status} />
            <SeverityStatusBadge severity={recall.severity} />
            <Link href={`/verify/${encodeURIComponent(recall.batchId)}`} className="font-mono text-xs text-mr-brand hover:underline">
              Batch {recall.batchId}
            </Link>
          </div>
        </div>
        {recall.status === "Active" ? (
          <ActionButton
            label="Clear recall"
            variant="danger"
            size="md"
            build={(caller) => buildClearRecallMessage({ caller, realmPath: config.realmPath }, recall.recallId)}
            readBack={(realmReader) => realmReader.getRecall(recall.recallId)}
            onConfirmed={resource.reload}
            confirm={{
              title: `Clear recall ${recall.recallId}?`,
              description:
                "This ends the active recall: the batch is no longer marked recalled, new transfers and acceptances are allowed again, and no new acknowledgements or responses are accepted. The history remains public.",
              confirmText: "Clear recall",
              variant: "danger",
            }}
          />
        ) : null}
      </div>

      <Tabs
        tabs={[
          { id: "overview", label: "Overview" },
          { id: "acks", label: `Acknowledgements (${oversight ? oversight.acknowledgements.length : "—"})` },
          { id: "responses", label: `Responses (${oversight ? oversight.responses.length : "—"})` },
          { id: "audit", label: "Audit" },
          { id: "transfers", label: `Transfers (${detail.transfers ? pendingTransfers.length : "—"})` },
        ]}
        activeTab={tab}
        onChange={(id) => setTab(id as Tab)}
        variant="pills"
      />

      {tab === "overview" ? (
        <div className="space-y-5">
          <Card className={recall.status === "Active" ? "border-mr-danger/30" : undefined}>
            <CardHeader>
              <CardTitle>Recall facts</CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              <DefinitionList
                items={[
                  { label: "Reason", value: recall.reason || "—" },
                  { label: "Severity", value: <SeverityStatusBadge severity={recall.severity} /> },
                  { label: "Status", value: <RecallStatusBadge status={recall.status} /> },
                  { label: "Issued by", value: recall.issuedBy, mono: true },
                  { label: "Issued at", value: formatTimestamp(recall.issuedAt) },
                  ...(recall.clearedAt ? [{ label: "Cleared at", value: formatTimestamp(recall.clearedAt) }] : []),
                  ...(recall.clearedBy ? [{ label: "Cleared by", value: recall.clearedBy, mono: true }] : []),
                ]}
              />
              <div className="flex flex-wrap gap-3 border-t border-mr-border pt-4">
                <CopyId value={recall.recallId} label="Recall ID" />
                <CopyId value={recall.batchId} label="Batch ID" />
              </div>
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <ShieldCheck aria-hidden className="size-5 text-mr-text-muted" /> Batch record
              </CardTitle>
            </CardHeader>
            <CardContent>
              {!detail.verification ? null : detail.verification.status === "not_found" ? (
                <Notice tone="warning" title="Batch record unavailable">
                  The realm reports no batch for {recall.batchId}.
                </Notice>
              ) : detail.verification.status !== "ok" ? (
                <ReadFailure result={detail.verification} onRetry={resource.reload} />
              ) : verification ? (
                <DefinitionList
                  items={[
                    { label: "Batch", value: verification.batchId, mono: true },
                    { label: "Product", value: verification.productName || verification.productId },
                    { label: "Manufacturer", value: verification.manufacturerName || verification.manufacturerId },
                    { label: "Lot", value: verification.lotNumber, mono: true },
                    { label: "Manufacture date", value: formatCalendarDate(verification.manufactureDate) },
                    { label: "Expiry date", value: formatCalendarDate(verification.expiryDate) },
                    { label: "Initial quantity", value: verification.initialQuantity.toLocaleString("en-US") },
                  ]}
                />
              ) : null}
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Provenance</CardTitle>
            </CardHeader>
            <CardContent>
              <ProvenanceLegend />
              <p className="mt-3 text-xs text-mr-text-muted">
                Acknowledgements, responses, and audit entries below are written by transactions and read from the public
                oversight record. Response quantities are self-reported; LedgerHolding and Unreconciled are computed by the
                realm.
              </p>
            </CardContent>
          </Card>
        </div>
      ) : null}

      {tab === "acks" || tab === "responses" || tab === "audit" ? (
        <Card>
          <CardHeader>
            <CardTitle>
              {tab === "acks" ? "Acknowledgements" : tab === "responses" ? "Responses" : "Recall audit"}
            </CardTitle>
          </CardHeader>
          <CardContent>
            {detail.oversight.status !== "ok" ? (
              <ReadFailure
                result={
                  detail.oversight.status === "not_found"
                    ? { status: "malformed", message: "The public oversight record returned no recall." }
                    : detail.oversight
                }
                onRetry={resource.reload}
              />
            ) : tab === "acks" ? (
              <DataTable<RecallAcknowledgement>
                columns={[
                  {
                    key: "organization",
                    header: "Organization",
                    render: (record) => nameById.get(record.organizationId)?.name ?? <span className="font-mono text-xs">{record.organizationId}</span>,
                  },
                  { key: "wallet", header: "Wallet", render: (record) => <span className="font-mono text-xs">{record.wallet}</span> },
                  { key: "at", header: "Acknowledged at", render: (record) => <span className="whitespace-nowrap">{formatTimestamp(record.acknowledgedAt)}</span> },
                ]}
                data={detail.oversight.value.acknowledgements}
                keyExtractor={(record) => `${record.organizationId}-${record.acknowledgedAt ?? ""}`}
                emptyTitle="No organization has acknowledged this recall."
              />
            ) : tab === "responses" ? (
              <DataTable<RecallResponse>
                columns={[
                  {
                    key: "organization",
                    header: "Organization",
                    render: (record) => nameById.get(record.organizationId)?.name ?? <span className="font-mono text-xs">{record.organizationId}</span>,
                  },
                  { key: "holding", header: "Ledger holding", align: "right", render: (record) => record.ledgerHolding.toLocaleString("en-US") },
                  { key: "quarantined", header: "Quarantined", align: "right", render: (record) => record.quarantined.toLocaleString("en-US") },
                  { key: "dispensed", header: "Dispensed before recall", align: "right", render: (record) => record.dispensedBeforeRecall.toLocaleString("en-US") },
                  { key: "damaged", header: "Damaged", align: "right", render: (record) => record.damaged.toLocaleString("en-US") },
                  { key: "returned", header: "Returned", align: "right", render: (record) => record.returned.toLocaleString("en-US") },
                  {
                    key: "unreconciled",
                    header: "Unreconciled",
                    align: "right",
                    render: (record) =>
                      record.unreconciled === 0 ? (
                        <span className="tabular-nums text-mr-success">0</span>
                      ) : (
                        <span className="tabular-nums text-mr-warning">{record.unreconciled.toLocaleString("en-US")}</span>
                      ),
                  },
                  { key: "submitted", header: "Submitted at", render: (record) => <span className="whitespace-nowrap">{formatTimestamp(record.submittedAt)}</span> },
                ]}
                data={detail.oversight.value.responses}
                keyExtractor={(record) => `${record.organizationId}-${record.submittedAt ?? ""}`}
                emptyTitle="No organization has submitted a response."
              />
            ) : (
              <DataTable<AuditRecord>
                columns={[
                  { key: "timestamp", header: "Timestamp", render: (record) => <span className="whitespace-nowrap">{formatTimestamp(record.timestamp)}</span> },
                  { key: "action", header: "Action", render: (record) => <span className="text-sm">{record.action}</span> },
                  {
                    key: "organization",
                    header: "Organization",
                    render: (record) => (record.organizationId ? nameById.get(record.organizationId)?.name ?? record.organizationId : <span className="text-mr-text-muted">Regulator</span>),
                  },
                  { key: "wallet", header: "Wallet", render: (record) => <span className="font-mono text-xs">{record.wallet}</span> },
                ]}
                data={detail.oversight.value.audit}
                keyExtractor={(record) => `${record.action}-${record.timestamp ?? ""}-${record.wallet}`}
                emptyTitle="No audit entries recorded for this recall."
              />
            )}
            {detail.oversight.status === "ok" ? (
              <p className="mt-3 flex items-center gap-2 text-xs text-mr-text-muted">
                <RotateCcw aria-hidden className="size-3.5" /> Acknowledgement and response records are single-entry per
                organization and cannot be edited. A zero count here is a confirmed count from the public oversight read.
              </p>
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      {tab === "transfers" ? (
        <Card>
          <CardHeader>
            <CardTitle>Pending transfers on this batch</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            {detail.transfers ? <TraversalNotice report={detail.transfers.report} /> : null}
            <p className="text-sm text-mr-text-muted">
              Finding affected transfers requires walking every organization&apos;s transfer list. The realm has no global
              transfer index, so treat this as a bounded view.
            </p>
            {detail.transfers ? (
              <DataTable<Transfer>
                columns={[
                  {
                    key: "transfer",
                    header: "Transfer",
                    render: (transfer) => (
                      <Link href={`/regulator/transfers/${encodeURIComponent(transfer.id)}`} className="font-mono text-xs text-mr-brand hover:underline">
                        {transfer.id}
                      </Link>
                    ),
                  },
                  { key: "sender", header: "Sender", render: (transfer) => nameById.get(transfer.senderId)?.name ?? transfer.senderId },
                  { key: "recipient", header: "Recipient", render: (transfer) => nameById.get(transfer.recipientId)?.name ?? transfer.recipientId },
                  { key: "quantity", header: "Quantity", align: "right", render: (transfer) => transfer.quantity.toLocaleString("en-US") },
                  { key: "status", header: "Status", render: (transfer) => <TransferStatusBadge status={transfer.status} /> },
                ]}
                data={pendingTransfers}
                keyExtractor={(transfer) => transfer.id}
                emptyTitle="No pending transfers were found for this batch."
                emptyDescription="Open the transfer from the regulator transfer list if you know its ID."
              />
            ) : (
              <p className="text-sm text-mr-text-muted">The transfer traversal could not run because the organization registry is unavailable.</p>
            )}
            <Badge tone="neutral">Resolution happens on the transfer detail</Badge>
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
