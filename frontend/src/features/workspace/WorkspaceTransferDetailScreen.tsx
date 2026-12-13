"use client";

import Link from "next/link";
import { Building2, Package, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyId } from "@/components/ui/CopyId";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { DataTable } from "@/components/ui/Table";
import { ActionButton } from "@/features/shared/ActionButton";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure, NotFoundPanel } from "@/features/shared/ReadFailure";
import { TransferStatusBadge } from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { useActiveOrg } from "./useActiveOrg";
import {
  buildAcceptTransferMessage,
  buildCancelTransferMessage,
  buildRejectTransferMessage,
} from "@/features/blockchain/writes";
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
  const [batch, sender, recipient, audit, activeRecall, senderInventory, recipientInventory] = await Promise.all([
    reader.getBatch(record.batchId),
    reader.getOrganization(record.senderId),
    reader.getOrganization(record.recipientId),
    reader.listTransferAudit(record.id),
    reader.activeRecallForBatch(record.batchId),
    reader.getInventory(record.senderId, record.batchId),
    reader.getInventory(record.recipientId, record.batchId),
  ]);

  const product = batch.status === "ok" ? await reader.getProduct(batch.value.productId) : null;

  return { transfer, batch, product, sender, recipient, audit, activeRecall, senderInventory, recipientInventory };
}

export function WorkspaceTransferDetailScreen({ transferId }: { transferId: string }) {
  const org = useActiveOrg();
  const { reader, config } = useRealm();
  const resource = useResource(() => loadTransfer(reader, transferId), transferId);

  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return <ReadFailure result={{ status: "rpc_error", message: resource.state.message }} onRetry={resource.reload} />;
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
  if (detail.transfer.status !== "ok") return <ReadFailure result={detail.transfer} onRetry={resource.reload} />;

  const transfer = detail.transfer.value;
  const isSender = org?.id === transfer.senderId;
  const isRecipient = org?.id === transfer.recipientId;
  const isParty = isSender || isRecipient;
  const activeOrg = org?.status === "Active";
  const pending = transfer.status === "Pending";
  const recalled = detail.activeRecall.status === "ok";

  const batch = detail.batch && detail.batch.status === "ok" ? detail.batch.value : null;
  const product = detail.product && detail.product.status === "ok" ? detail.product.value : null;
  const senderName = detail.sender && detail.sender.status === "ok" ? detail.sender.value.name : transfer.senderId;
  const recipientName = detail.recipient && detail.recipient.status === "ok" ? detail.recipient.value.name : transfer.recipientId;

  const senderPosition = detail.senderInventory.status === "ok" ? detail.senderInventory.value : null;
  const recipientPosition = detail.recipientInventory.status === "ok" ? detail.recipientInventory.value : null;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-caption text-mr-text-muted">
            {isParty ? "Transfer" : "Transfer (read-only — your wallet is not a party)"}
          </p>
          <h1 className="mt-1 font-mono text-h1 text-mr-text">{transfer.id}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <TransferStatusBadge status={transfer.status} />
            <Badge tone={isSender ? "neutral" : "info"}>{isSender ? "Outgoing" : isRecipient ? "Incoming" : "Other organization"}</Badge>
            {recalled ? <Badge tone="danger">Batch under active recall</Badge> : null}
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/app/batches/${encodeURIComponent(transfer.batchId)}`} className="inline-flex h-9 items-center rounded-md border border-mr-border bg-mr-surface px-4 text-sm font-medium text-mr-text hover:bg-mr-surface-subtle">
            View batch
          </Link>
        </div>
      </div>

      {recalled ? (
        <Notice tone="danger" title="Batch is under an active recall">
          Acceptance is blocked while the recall is active. The sender may still cancel a pending transfer, and the
          regulator can resolve it. This transfer moved no custody unless it was already accepted.
        </Notice>
      ) : null}

      {!isParty ? (
        <Notice tone="neutral" title="Your organization is not the sender or recipient">
          The record is public, but action controls are hidden because your wallet is not a party to this transfer.
        </Notice>
      ) : null}

      {isParty && !activeOrg ? (
        <Notice tone="warning" title={`Your organization is ${org?.status}`}>
          Action controls require an active organization.
        </Notice>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle>Transfer record</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <DefinitionList
              items={[
                { label: "Transfer ID", value: transfer.id, mono: true },
                { label: "Batch", value: transfer.batchId, mono: true },
                { label: "Product", value: product ? product.name : batch ? batch.productId : "Unavailable" },
                { label: "Lot", value: batch ? batch.lotNumber : "Unavailable", mono: true },
                { label: "Sender", value: senderName },
                { label: "Sender ID", value: transfer.senderId, mono: true },
                { label: "Recipient", value: recipientName },
                { label: "Recipient ID", value: transfer.recipientId, mono: true },
                { label: "Quantity", value: transfer.quantity.toLocaleString("en-US") },
              ]}
            />
            <div className="flex flex-wrap gap-3 border-t border-mr-border pt-4">
              <CopyId value={transfer.id} label="Transfer ID" />
              <CopyId value={transfer.batchId} label="Batch ID" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle>Lifecycle</CardTitle>
          </CardHeader>
          <CardContent>
            <DefinitionList
              layout="stack"
              items={[
                {
                  label: "Initiated",
                  value: (
                    <span>
                      {formatTimestamp(transfer.initiatedAt)} by <span className="font-mono">{transfer.initiatedBy}</span>
                    </span>
                  ),
                },
                ...(transfer.acceptedAt
                  ? [
                      {
                        label: "Accepted",
                        value: (
                          <span>
                            {formatTimestamp(transfer.acceptedAt)} by <span className="font-mono">{transfer.acceptedBy}</span>
                          </span>
                        ),
                      },
                    ]
                  : []),
                ...(transfer.rejectedAt
                  ? [
                      {
                        label: "Rejected",
                        value: (
                          <span>
                            {formatTimestamp(transfer.rejectedAt)} by <span className="font-mono">{transfer.rejectedBy}</span>
                          </span>
                        ),
                      },
                    ]
                  : []),
                ...(transfer.cancelledAt
                  ? [
                      {
                        label: "Cancelled",
                        value: (
                          <span>
                            {formatTimestamp(transfer.cancelledAt)} by <span className="font-mono">{transfer.cancelledBy}</span>
                          </span>
                        ),
                      },
                    ]
                  : []),
                ...(transfer.status === "Pending"
                  ? [{ label: "Current state", value: "Awaiting the recipient. A transfer does not expire." }]
                  : []),
              ]}
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-3">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-h3">
              <Building2 aria-hidden className="size-4 text-mr-text-muted" /> Sender custody
            </CardTitle>
          </CardHeader>
          <CardContent>
            {detail.senderInventory.status === "ok" ? (
              <DefinitionList
                items={[
                  { label: "Available", value: detail.senderInventory.value.available.toLocaleString("en-US") },
                  { label: "Reserved", value: detail.senderInventory.value.reserved.toLocaleString("en-US") },
                  {
                    label: "Total",
                    value: (detail.senderInventory.value.available + detail.senderInventory.value.reserved).toLocaleString("en-US"),
                  },
                ]}
              />
            ) : (
              <p className="text-sm text-mr-text-muted">No inventory position read for the sender.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-h3">
              <Building2 aria-hidden className="size-4 text-mr-text-muted" /> Recipient custody
            </CardTitle>
          </CardHeader>
          <CardContent>
            {detail.recipientInventory.status === "ok" ? (
              <DefinitionList
                items={[
                  { label: "Available", value: detail.recipientInventory.value.available.toLocaleString("en-US") },
                  { label: "Reserved", value: detail.recipientInventory.value.reserved.toLocaleString("en-US") },
                  {
                    label: "Total",
                    value: (detail.recipientInventory.value.available + detail.recipientInventory.value.reserved).toLocaleString("en-US"),
                  },
                ]}
              />
            ) : (
              <p className="text-sm text-mr-text-muted">No inventory position read for the recipient.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-h3">
              <Package aria-hidden className="size-4 text-mr-text-muted" /> Impact
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-2 text-sm text-mr-text-muted">
            <p>
              {pending
                ? `${transfer.quantity.toLocaleString("en-US")} units are reserved from the sender and have not moved.`
                : transfer.status === "Accepted"
                  ? `${transfer.quantity.toLocaleString("en-US")} units moved to the recipient.`
                  : `Reserved units returned to the sender; no custody moved.`}
            </p>
            {senderPosition && recipientPosition ? (
              <p className="text-xs">
                Sender available reflects this transfer’s reservation; recipient available reflects accepted custody only.
              </p>
            ) : null}
          </CardContent>
        </Card>
      </div>

      {isParty && pending && activeOrg ? (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert aria-hidden className="size-5 text-mr-text-muted" /> Actions
            </CardTitle>
          </CardHeader>
          <CardContent className="flex flex-wrap gap-4">
            {isRecipient ? (
              <>
                <ActionButton
                  label="Accept transfer"
                  variant="primary"
                  size="md"
                  build={(caller) => buildAcceptTransferMessage({ caller, realmPath: config.realmPath }, transfer.id)}
                  readBack={(realmReader) => realmReader.getTransfer(transfer.id)}
                  onConfirmed={resource.reload}
                  blocker={recalled ? "The batch is under an active recall, so acceptance is blocked by the realm." : null}
                  confirm={{
                    title: `Accept transfer ${transfer.id}?`,
                    description: `${transfer.quantity.toLocaleString("en-US")} units move into your inventory. This is final and cannot be undone.`,
                    confirmText: "Accept transfer",
                    variant: "primary",
                  }}
                />
                <ActionButton
                  label="Reject transfer"
                  variant="danger"
                  size="md"
                  build={(caller) => buildRejectTransferMessage({ caller, realmPath: config.realmPath }, transfer.id)}
                  readBack={(realmReader) => realmReader.getTransfer(transfer.id)}
                  onConfirmed={resource.reload}
                  confirm={{
                    title: `Reject transfer ${transfer.id}?`,
                    description: "The reserved units return to the sender's available balance. This is final.",
                    confirmText: "Reject transfer",
                    variant: "danger",
                  }}
                />
              </>
            ) : null}
            {isSender ? (
              <ActionButton
                label="Cancel transfer"
                variant="danger"
                size="md"
                build={(caller) => buildCancelTransferMessage({ caller, realmPath: config.realmPath }, transfer.id)}
                readBack={(realmReader) => realmReader.getTransfer(transfer.id)}
                onConfirmed={resource.reload}
                confirm={{
                  title: `Cancel transfer ${transfer.id}?`,
                  description: "The reserved units return to your available balance. This is final.",
                  confirmText: "Cancel transfer",
                  variant: "danger",
                }}
              />
            ) : null}
          </CardContent>
        </Card>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>Audit trail</CardTitle>
        </CardHeader>
        <CardContent>
          {detail.audit.status === "not_found" ? (
            <p className="text-sm text-mr-text-muted">No audit entries recorded for this transfer.</p>
          ) : detail.audit.status !== "ok" ? (
            <ReadFailure result={detail.audit} onRetry={resource.reload} />
          ) : (
            <DataTable<AuditRecord>
              columns={[
                {
                  key: "timestamp",
                  header: "Timestamp",
                  render: (record) => <span className="whitespace-nowrap">{formatTimestamp(record.timestamp)}</span>,
                },
                { key: "action", header: "Action", render: (record) => <span className="text-sm">{record.action}</span> },
                {
                  key: "organization",
                  header: "Organization",
                  render: (record) => (record.organizationId ? record.organizationId : <span className="text-mr-text-muted">Regulator</span>),
                },
                { key: "wallet", header: "Wallet", render: (record) => <span className="font-mono text-xs">{record.wallet}</span> },
              ]}
              data={detail.audit.value}
              keyExtractor={(record) => `${record.action}-${record.timestamp ?? ""}-${record.organizationId}-${record.wallet}`}
              emptyTitle="No audit entries recorded for this transfer."
            />
          )}
          <p className="mt-3 text-xs text-mr-text-muted">
            The audit is per-transfer only. Recall audit entries are not included here.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
