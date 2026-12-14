"use client";

import Link from "next/link";
import { ArrowUpRight, Package, ShieldAlert } from "lucide-react";
import { CopyId } from "@/components/ui/CopyId";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { Timeline, type TimelineItem } from "@/components/ui/Timeline";
import { DataTable } from "@/components/ui/Table";
import { PageHeader } from "@/components/layout/PageHeader";
import { ActionButton } from "@/features/shared/ActionButton";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure, NotFoundPanel } from "@/features/shared/ReadFailure";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { buildResolveRecalledTransferMessage } from "@/features/blockchain/writes";
import { formatTimestamp } from "@/lib/utils/format";
import type { MedRelayReader, ReadResult } from "@/lib/gno/adapter";
import type {
  AuditRecord,
  Batch,
  InventoryPosition,
  Organization,
  Product,
  Recall,
  Transfer,
} from "@/lib/types/medrelay";

interface TransferDetail {
  transfer: ReadResult<Transfer>;
  batch: ReadResult<Batch> | null;
  product: ReadResult<Product> | null;
  sender: ReadResult<Organization> | null;
  recipient: ReadResult<Organization> | null;
  audit: ReadResult<AuditRecord[]>;
  activeRecall: ReadResult<Recall>;
  senderInventory: ReadResult<InventoryPosition>;
  recipientInventory: ReadResult<InventoryPosition>;
}

async function loadTransfer(reader: MedRelayReader, transferId: string): Promise<TransferDetail> {
  const transfer = await reader.getTransfer(transferId);
  if (transfer.status !== "ok") {
    return {
      transfer,
      batch: null,
      product: null,
      sender: null,
      recipient: null,
      audit: { status: "not_found" },
      activeRecall: { status: "not_found" },
      senderInventory: { status: "not_found" },
      recipientInventory: { status: "not_found" },
    };
  }

  const record = transfer.value;
  const [batch, sender, recipient, audit, activeRecall, senderInventory, recipientInventory] =
    await Promise.all([
      reader.getBatch(record.batchId),
      reader.getOrganization(record.senderId),
      reader.getOrganization(record.recipientId),
      reader.listTransferAudit(record.id),
      reader.activeRecallForBatch(record.batchId),
      reader.getInventory(record.senderId, record.batchId),
      reader.getInventory(record.recipientId, record.batchId),
    ]);
  const product = batch.status === "ok" ? await reader.getProduct(batch.value.productId) : null;

  return {
    transfer,
    batch,
    product,
    sender,
    recipient,
    audit,
    activeRecall,
    senderInventory,
    recipientInventory,
  };
}

export function RegulatorTransferDetailScreen({ transferId }: { transferId: string }) {
  const { reader, config } = useRealm();
  const resource = useResource(() => loadTransfer(reader, transferId), transferId);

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
  if (detail.transfer.status === "not_found") {
    return (
      <NotFoundPanel
        title={`No transfer with ID “${transferId}” exists.`}
        description="Check the transfer ID and the configured chain."
        actionLabel="Refresh"
        onAction={resource.reload}
      />
    );
  }
  if (detail.transfer.status !== "ok")
    return <ReadFailure result={detail.transfer} onRetry={resource.reload} />;

  const transfer = detail.transfer.value;
  const batch = detail.batch && detail.batch.status === "ok" ? detail.batch.value : null;
  const product = detail.product && detail.product.status === "ok" ? detail.product.value : null;
  const senderName =
    detail.sender && detail.sender.status === "ok" ? detail.sender.value.name : transfer.senderId;
  const recipientName =
    detail.recipient && detail.recipient.status === "ok"
      ? detail.recipient.value.name
      : transfer.recipientId;
  const recalled = detail.activeRecall.status === "ok";
  const resolvable = transfer.status === "Pending" && recalled;

  const lifecycle: TimelineItem[] = [
    {
      title: "Initiated",
      tone: "brand",
      meta: formatTimestamp(transfer.initiatedAt),
      description: `${transfer.quantity.toLocaleString("en-US")} units reserved from ${senderName} by ${transfer.initiatedBy}.`,
    },
    ...(transfer.acceptedAt
      ? [
          {
            title: "Accepted",
            tone: "success" as const,
            meta: formatTimestamp(transfer.acceptedAt),
            description: `Custody transferred to ${recipientName} by ${transfer.acceptedBy}.`,
          },
        ]
      : []),
    ...(transfer.rejectedAt
      ? [
          {
            title: "Rejected",
            tone: "danger" as const,
            meta: formatTimestamp(transfer.rejectedAt),
            description: `Reserved units returned to the sender by ${transfer.rejectedBy}.`,
          },
        ]
      : []),
    ...(transfer.cancelledAt
      ? [
          {
            title: "Cancelled",
            tone: "neutral" as const,
            meta: formatTimestamp(transfer.cancelledAt),
            description: `Reserved units returned to the sender by ${transfer.cancelledBy}.`,
          },
        ]
      : []),
    ...(transfer.status === "Pending"
      ? [
          {
            title: "Awaiting the recipient",
            tone: "warning" as const,
            current: true,
            description: "A transfer does not expire. It stays pending until accepted, rejected or cancelled.",
          },
        ]
      : []),
  ];

  return (
    <div className="space-y-8">
      <PageHeader
        title={transfer.id}
        description={`${transfer.quantity.toLocaleString("en-US")} units of batch ${transfer.batchId} from ${senderName} to ${recipientName}.`}
        badges={[
          {
            label: transfer.status,
            tone:
              transfer.status === "Pending"
                ? "warning"
                : transfer.status === "Accepted"
                  ? "success"
                  : "neutral",
          },
          ...(recalled ? [{ label: "Batch under active recall", tone: "danger" as const }] : []),
        ]}
        actions={
          <>
            <Link
              href={`/verify/${encodeURIComponent(transfer.batchId)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-mr-border bg-mr-surface px-4 text-[13px] font-medium text-mr-text transition-colors hover:border-mr-border-strong hover:bg-mr-surface-subtle"
            >
              Public record
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            {resolvable ? (
              <ActionButton
                label="Resolve recalled transfer"
                variant="danger"
                size="md"
                build={(caller) =>
                  buildResolveRecalledTransferMessage(
                    { caller, realmPath: config.realmPath },
                    transfer.id,
                  )
                }
                readBack={(realmReader) => realmReader.getTransfer(transfer.id)}
                onConfirmed={resource.reload}
                confirm={{
                  title: `Resolve recalled transfer ${transfer.id}?`,
                  description:
                    "This releases the sender's reserved quantity back to the sender's available balance and marks the transfer Cancelled. It never moves custody to the recipient.",
                  confirmText: "Resolve transfer",
                  variant: "danger",
                }}
              />
            ) : null}
          </>
        }
      />

      {recalled ? (
        <Notice tone="danger" title="Batch is under an active recall">
          {resolvable
            ? "This pending transfer can be resolved, which cancels it and releases the sender's reserved units."
            : "Acceptance is blocked by the realm while the recall is active. Only a pending transfer can be resolved."}
          {detail.activeRecall.status === "ok" ? (
            <>
              {" "}
              <Link
                href={`/regulator/recalls/${encodeURIComponent(detail.activeRecall.value.recallId)}`}
                className="font-medium underline"
              >
                Open recall oversight
              </Link>
              .
            </>
          ) : null}
        </Notice>
      ) : transfer.status === "Pending" ? (
        <Notice tone="neutral" title="No active recall">
          Resolution is only allowed for a pending transfer whose batch is under an active recall. The
          sender or recipient must act instead.
        </Notice>
      ) : null}

      <div className="grid gap-8 lg:grid-cols-[1.25fr_1fr]">
        <section aria-labelledby="transfer-record" className="min-w-0">
          <h2 id="transfer-record" className="text-caption text-mr-text-subtle">
            Transfer record
          </h2>
          <div className="mt-3">
            <DefinitionList
              items={[
                { label: "Transfer ID", value: transfer.id, mono: true },
                { label: "Batch", value: transfer.batchId, mono: true },
                {
                  label: "Product",
                  value: product ? product.name : batch ? batch.productId : "Unavailable",
                },
                { label: "Lot", value: batch ? batch.lotNumber : "Unavailable", mono: true },
                { label: "Sender", value: senderName },
                { label: "Sender ID", value: transfer.senderId, mono: true },
                { label: "Recipient", value: recipientName },
                { label: "Recipient ID", value: transfer.recipientId, mono: true },
                { label: "Quantity", value: transfer.quantity.toLocaleString("en-US") },
              ]}
            />
          </div>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 border-t border-mr-border pt-4">
            <CopyId value={transfer.id} label="Transfer ID" />
            <CopyId value={transfer.batchId} label="Batch ID" />
          </div>
        </section>

        <section
          aria-labelledby="transfer-lifecycle"
          className="min-w-0 lg:border-l lg:border-mr-border lg:pl-8"
        >
          <h2 id="transfer-lifecycle" className="text-caption text-mr-text-subtle">
            Lifecycle
          </h2>
          <div className="mt-4">
            <Timeline items={lifecycle} compact />
          </div>
        </section>
      </div>

      <section aria-labelledby="custody" className="border-t border-mr-border pt-7">
        <h2 id="custody" className="text-caption text-mr-text-subtle">
          Custody positions
        </h2>
        <div className="mt-4 grid gap-5 sm:grid-cols-3">
          <CustodyBlock
            title="Sender"
            subtitle={senderName}
            result={detail.senderInventory}
          />
          <CustodyBlock
            title="Recipient"
            subtitle={recipientName}
            result={detail.recipientInventory}
          />
          <div className="rounded-lg bg-mr-surface px-4 py-4 ring-1 ring-mr-border">
            <p className="flex items-center gap-2 text-[12.5px] font-medium text-mr-text">
              <Package className="h-4 w-4 text-mr-text-subtle" aria-hidden="true" /> Impact
            </p>
            <p className="mt-2 text-[13px] leading-relaxed text-mr-text-muted">
              {transfer.status === "Pending"
                ? `${transfer.quantity.toLocaleString("en-US")} units are reserved from the sender and have not moved.`
                : transfer.status === "Accepted"
                  ? `${transfer.quantity.toLocaleString("en-US")} units moved to the recipient.`
                  : "Reserved units returned to the sender; no custody moved."}
            </p>
          </div>
        </div>
      </section>

      <section aria-labelledby="transfer-audit" className="border-t border-mr-border pt-7">
        <div className="mb-4 flex flex-wrap items-baseline justify-between gap-2">
          <h2
            id="transfer-audit"
            className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.015em] text-mr-text"
          >
            <ShieldAlert className="h-4 w-4 text-mr-text-subtle" aria-hidden="true" /> Audit trail
          </h2>
          <span className="text-[12px] text-mr-text-subtle">
            Per-transfer only · recall audit is separate
          </span>
        </div>
        {detail.audit.status === "not_found" ? (
          <p className="rounded-lg border border-dashed border-mr-border px-4 py-6 text-[13px] text-mr-text-muted">
            No audit entries recorded for this transfer.
          </p>
        ) : detail.audit.status !== "ok" ? (
          <ReadFailure result={detail.audit} onRetry={resource.reload} />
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
                    record.organizationId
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
            data={detail.audit.value}
            keyExtractor={(record) => `${record.action}-${record.timestamp ?? ""}-${record.wallet}`}
            emptyTitle="No audit entries recorded for this transfer."
          />
        )}
      </section>
    </div>
  );
}

function CustodyBlock({
  title,
  subtitle,
  result,
}: {
  title: string;
  subtitle: string;
  result: ReadResult<InventoryPosition>;
}) {
  return (
    <div className="rounded-lg bg-mr-surface px-4 py-4 ring-1 ring-mr-border">
      <p className="text-[12.5px] font-medium text-mr-text">{title}</p>
      <p className="mt-0.5 truncate text-[12px] text-mr-text-subtle">{subtitle}</p>
      {result.status === "ok" ? (
        <dl className="mt-3 grid grid-cols-3 gap-3">
          {[
            ["Available", result.value.available],
            ["Reserved", result.value.reserved],
            ["Total", result.value.available + result.value.reserved],
          ].map(([label, value]) => (
            <div key={String(label)}>
              <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-mr-text-subtle">
                {label}
              </dt>
              <dd className="mt-0.5 font-display text-[18px] font-semibold leading-none tabular-nums text-mr-text">
                {(value as number).toLocaleString("en-US")}
              </dd>
            </div>
          ))}
        </dl>
      ) : (
        <p className="mt-3 text-[12px] text-mr-text-muted">No inventory position read.</p>
      )}
    </div>
  );
}
