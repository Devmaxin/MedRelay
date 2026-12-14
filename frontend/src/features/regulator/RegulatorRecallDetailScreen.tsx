"use client";

import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, ShieldCheck, TriangleAlert } from "lucide-react";
import { CopyId } from "@/components/ui/CopyId";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { DataTable } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { PageHeader, SectionHeader } from "@/components/layout/PageHeader";
import { ActionButton } from "@/features/shared/ActionButton";
import { LoadingPanel, Notice, ProvenanceLegend } from "@/features/shared/PageState";
import { ReadFailure, NotFoundPanel } from "@/features/shared/ReadFailure";
import { TraversalNotice } from "@/features/shared/TraversalNotice";
import {
  RecallStatusBadge,
  SeverityStatusBadge,
  TransferStatusBadge,
} from "@/features/shared/StatusBadges";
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
    return {
      recall,
      verification: null,
      oversight: { status: "not_found" },
      organizations: null,
      transfers: null,
    };
  }

  const [verification, oversight, organizations] = await Promise.all([
    reader.getBatchVerification(recall.value.batchId),
    reader.getRecallOversight(recall.value.recallId),
    reader.listOrganizations(),
  ]);

  const transfers =
    organizations.status === "ok" ? await loadAllTransfers(reader, organizations.value) : null;

  return { recall, verification, oversight, organizations, transfers };
}

type Tab = "overview" | "acks" | "responses" | "audit" | "transfers";

export function RegulatorRecallDetailScreen({ recallId }: { recallId: string }) {
  const { reader, config } = useRealm();
  const resource = useResource(() => loadRecall(reader, recallId), recallId);
  const [tab, setTab] = useState<Tab>("overview");

  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return (
      <ReadFailure
        result={{ status: "rpc_error", message: resource.state.message }}
        onRetry={resource.reload}
      />
    );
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
  if (detail.recall.status !== "ok")
    return <ReadFailure result={detail.recall} onRetry={resource.reload} />;

  const recall = detail.recall.value;
  const oversight = detail.oversight.status === "ok" ? detail.oversight.value : null;
  const verification =
    detail.verification && detail.verification.status === "ok" ? detail.verification.value : null;

  const nameById = new Map<string, Organization>();
  if (detail.organizations && detail.organizations.status === "ok") {
    for (const organization of detail.organizations.value) nameById.set(organization.id, organization);
  }

  const pendingTransfers =
    detail.transfers?.transfers.filter(
      (transfer) => transfer.batchId === recall.batchId && transfer.status === "Pending",
    ) ?? [];

  const active = recall.status === "Active";

  return (
    <div className="space-y-8">
      <PageHeader
        title={recall.recallId}
        description={recall.reason || "No reason recorded."}
        badges={[
          { label: recall.status, tone: active ? "danger" : "neutral" },
          {
            label: `${recall.severity} severity`,
            tone:
              recall.severity === "Critical" || recall.severity === "High"
                ? "danger"
                : recall.severity === "Medium"
                  ? "warning"
                  : "neutral",
          },
        ]}
        metadata={[{ label: "Batch", value: recall.batchId }]}
        actions={
          <>
            <Link
              href={`/verify/${encodeURIComponent(recall.batchId)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-mr-border bg-mr-surface px-4 text-[13px] font-medium text-mr-text transition-colors hover:border-mr-border-strong hover:bg-mr-surface-subtle"
            >
              Public record
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            {active ? (
              <ActionButton
                label="Clear recall"
                variant="danger"
                size="md"
                build={(caller) =>
                  buildClearRecallMessage({ caller, realmPath: config.realmPath }, recall.recallId)
                }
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
          </>
        }
      />

      {active ? (
        <Notice tone="danger" title="This recall is active">
          New transfers and acceptances for batch {recall.batchId} are blocked by the realm. Pending
          transfers can still be rejected or cancelled, and the regulator can resolve them.
        </Notice>
      ) : (
        <Notice tone="neutral" title="This recall is cleared">
          New transfers and acceptances for the batch are allowed again. Acknowledgements and
          responses are closed; stored records remain visible below.
        </Notice>
      )}

      <Tabs
        tabs={[
          { id: "overview", label: "Overview" },
          {
            id: "acks",
            label: `Acknowledgements (${oversight ? oversight.acknowledgements.length : "—"})`,
          },
          {
            id: "responses",
            label: `Responses (${oversight ? oversight.responses.length : "—"})`,
          },
          { id: "audit", label: "Audit" },
          {
            id: "transfers",
            label: `Transfers (${detail.transfers ? pendingTransfers.length : "—"})`,
          },
        ]}
        activeTab={tab}
        onChange={(id) => setTab(id as Tab)}
        variant="pills"
      />

      {tab === "overview" ? (
        <div className="space-y-9">
          <div className="grid gap-10 lg:grid-cols-2">
            <section aria-labelledby="facts">
              <h2 id="facts" className="flex items-center gap-2 text-caption text-mr-text-subtle">
                <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" /> Recall facts
              </h2>
              <div className="mt-3">
                <DefinitionList
                  items={[
                    { label: "Reason", value: recall.reason || "—" },
                    { label: "Severity", value: <SeverityStatusBadge severity={recall.severity} /> },
                    { label: "Status", value: <RecallStatusBadge status={recall.status} /> },
                    { label: "Issued by", value: recall.issuedBy, mono: true },
                    { label: "Issued at", value: formatTimestamp(recall.issuedAt) },
                    ...(recall.clearedAt
                      ? [{ label: "Cleared at", value: formatTimestamp(recall.clearedAt) }]
                      : []),
                    ...(recall.clearedBy
                      ? [{ label: "Cleared by", value: recall.clearedBy, mono: true }]
                      : []),
                  ]}
                />
              </div>
              <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 border-t border-mr-border pt-4">
                <CopyId value={recall.recallId} label="Recall ID" />
                <CopyId value={recall.batchId} label="Batch ID" />
              </div>
            </section>

            <section
              aria-labelledby="batch-record"
              className="min-w-0 lg:border-l lg:border-mr-border lg:pl-10"
            >
              <h2
                id="batch-record"
                className="flex items-center gap-2 text-caption text-mr-text-subtle"
              >
                <ShieldCheck className="h-3.5 w-3.5" aria-hidden="true" /> Batch record
              </h2>
              <div className="mt-3">
                {!detail.verification ? (
                  <p className="text-[13px] text-mr-text-muted">Batch record not read.</p>
                ) : detail.verification.status === "not_found" ? (
                  <Notice tone="warning" title="Batch record unavailable">
                    The realm reports no batch for {recall.batchId}.
                  </Notice>
                ) : detail.verification.status !== "ok" ? (
                  <ReadFailure result={detail.verification} onRetry={resource.reload} />
                ) : verification ? (
                  <DefinitionList
                    items={[
                      { label: "Batch", value: verification.batchId, mono: true },
                      {
                        label: "Product",
                        value: verification.productName || verification.productId,
                      },
                      {
                        label: "Manufacturer",
                        value: verification.manufacturerName || verification.manufacturerId,
                      },
                      { label: "Lot", value: verification.lotNumber, mono: true },
                      {
                        label: "Manufacture date",
                        value: formatCalendarDate(verification.manufactureDate),
                      },
                      { label: "Expiry date", value: formatCalendarDate(verification.expiryDate) },
                      {
                        label: "Initial quantity",
                        value: verification.initialQuantity.toLocaleString("en-US"),
                      },
                    ]}
                  />
                ) : null}
              </div>
            </section>
          </div>

          <section aria-labelledby="provenance" className="border-t border-mr-border pt-7">
            <h2 id="provenance" className="text-[15px] font-semibold text-mr-text">
              What this record is — and is not
            </h2>
            <div className="mt-3">
              <ProvenanceLegend />
            </div>
            <p className="mt-3 max-w-3xl text-[12px] leading-relaxed text-mr-text-subtle">
              Acknowledgements, responses, and audit entries are written by transactions and read
              from the public oversight record. Response quantities are self-reported; LedgerHolding
              and Unreconciled are computed by the realm.
            </p>
          </section>
        </div>
      ) : null}

      {tab === "acks" || tab === "responses" || tab === "audit" ? (
        <section aria-labelledby="oversight">
          <SectionHeader
            title={
              tab === "acks" ? "Acknowledgements" : tab === "responses" ? "Responses" : "Recall audit"
            }
            description="Read from the public oversight record for this recall."
          />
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
                  render: (record) =>
                    nameById.get(record.organizationId)?.name ?? (
                      <span className="font-mono text-[12px]">{record.organizationId}</span>
                    ),
                },
                {
                  key: "wallet",
                  header: "Wallet",
                  render: (record) => <span className="font-mono text-[12px]">{record.wallet}</span>,
                },
                {
                  key: "at",
                  header: "Acknowledged at",
                  render: (record) => (
                    <span className="whitespace-nowrap">{formatTimestamp(record.acknowledgedAt)}</span>
                  ),
                },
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
                  render: (record) =>
                    nameById.get(record.organizationId)?.name ?? (
                      <span className="font-mono text-[12px]">{record.organizationId}</span>
                    ),
                },
                {
                  key: "holding",
                  header: "Ledger holding",
                  align: "right",
                  render: (record) => record.ledgerHolding.toLocaleString("en-US"),
                },
                {
                  key: "quarantined",
                  header: "Quarantined",
                  align: "right",
                  render: (record) => record.quarantined.toLocaleString("en-US"),
                },
                {
                  key: "dispensed",
                  header: "Dispensed before recall",
                  align: "right",
                  render: (record) => record.dispensedBeforeRecall.toLocaleString("en-US"),
                },
                {
                  key: "damaged",
                  header: "Damaged",
                  align: "right",
                  render: (record) => record.damaged.toLocaleString("en-US"),
                },
                {
                  key: "returned",
                  header: "Returned",
                  align: "right",
                  render: (record) => record.returned.toLocaleString("en-US"),
                },
                {
                  key: "unreconciled",
                  header: "Unreconciled",
                  align: "right",
                  render: (record) =>
                    record.unreconciled === 0 ? (
                      <span className="tabular-nums text-mr-success">0</span>
                    ) : (
                      <span className="tabular-nums text-mr-warning">
                        {record.unreconciled.toLocaleString("en-US")}
                      </span>
                    ),
                },
                {
                  key: "submitted",
                  header: "Submitted at",
                  render: (record) => (
                    <span className="whitespace-nowrap">{formatTimestamp(record.submittedAt)}</span>
                  ),
                },
              ]}
              data={detail.oversight.value.responses}
              keyExtractor={(record) => `${record.organizationId}-${record.submittedAt ?? ""}`}
              emptyTitle="No organization has submitted a response."
            />
          ) : (
            <DataTable<AuditRecord>
              columns={[
                {
                  key: "timestamp",
                  header: "Timestamp",
                  render: (record) => (
                    <span className="whitespace-nowrap">{formatTimestamp(record.timestamp)}</span>
                  ),
                },
                {
                  key: "action",
                  header: "Action",
                  render: (record) => <span className="text-[13px]">{record.action}</span>,
                },
                {
                  key: "organization",
                  header: "Organization",
                  render: (record) =>
                    record.organizationId ? (
                      nameById.get(record.organizationId)?.name ?? record.organizationId
                    ) : (
                      <span className="text-mr-text-muted">Regulator</span>
                    ),
                },
                {
                  key: "wallet",
                  header: "Wallet",
                  render: (record) => <span className="font-mono text-[12px]">{record.wallet}</span>,
                },
              ]}
              data={detail.oversight.value.audit}
              keyExtractor={(record) => `${record.action}-${record.timestamp ?? ""}-${record.wallet}`}
              emptyTitle="No audit entries recorded for this recall."
            />
          )}
          {detail.oversight.status === "ok" ? (
            <p className="mt-4 border-t border-mr-border pt-4 text-[12px] leading-relaxed text-mr-text-subtle">
              Acknowledgement and response records are single-entry per organization and cannot be
              edited. A zero count here is a confirmed count from the public oversight read.
            </p>
          ) : null}
        </section>
      ) : null}

      {tab === "transfers" ? (
        <section aria-labelledby="transfers">
          <SectionHeader
            title="Pending transfers on this batch"
            description="Finding affected transfers requires walking every organization's transfer list. The realm has no global transfer index, so treat this as a bounded view."
          />
          {detail.transfers ? <TraversalNotice report={detail.transfers.report} /> : null}
          <div className="mt-4">
            {detail.transfers ? (
              <DataTable<Transfer>
                columns={[
                  {
                    key: "transfer",
                    header: "Transfer",
                    render: (transfer) => (
                      <Link
                        href={`/regulator/transfers/${encodeURIComponent(transfer.id)}`}
                        className="font-mono text-[12px] text-mr-text underline-offset-4 hover:underline"
                      >
                        {transfer.id}
                      </Link>
                    ),
                  },
                  {
                    key: "sender",
                    header: "Sender",
                    render: (transfer) =>
                      nameById.get(transfer.senderId)?.name ?? transfer.senderId,
                  },
                  {
                    key: "recipient",
                    header: "Recipient",
                    render: (transfer) =>
                      nameById.get(transfer.recipientId)?.name ?? transfer.recipientId,
                  },
                  {
                    key: "quantity",
                    header: "Quantity",
                    align: "right",
                    render: (transfer) => transfer.quantity.toLocaleString("en-US"),
                  },
                  {
                    key: "status",
                    header: "Status",
                    render: (transfer) => <TransferStatusBadge status={transfer.status} />,
                  },
                ]}
                data={pendingTransfers}
                keyExtractor={(transfer) => transfer.id}
                emptyTitle="No pending transfers were found for this batch."
                emptyDescription="Open the transfer from the regulator transfer list if you know its ID."
              />
            ) : (
              <p className="text-[13px] text-mr-text-muted">
                The transfer traversal could not run because the organization registry is unavailable.
              </p>
            )}
          </div>
          <p className="mt-4 border-t border-mr-border pt-4 text-[12px] leading-relaxed text-mr-text-subtle">
            Resolution happens on the transfer detail. A recall blocks new acceptances but does not
            automatically cancel pending transfers.
          </p>
        </section>
      ) : null}
    </div>
  );
}
