"use client";

import Link from "next/link";
import { ShieldAlert } from "lucide-react";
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
import { buildResolveRecalledTransferMessage } from "@/features/blockchain/writes";
import { formatTimestamp } from "@/lib/utils/format";
import type { MedRelayReader, ReadResult } from "@/lib/gno/adapter";
import type { AuditRecord, Batch, InventoryPosition, Organization, Product, Recall, Transfer } from "@/lib/types/medrelay";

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

export function RegulatorTransferDetailScreen({ transferId }: { transferId: string }) {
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
  const batch = detail.batch && detail.batch.status === "ok" ? detail.batch.value : null;
  const product = detail.product && detail.product.status === "ok" ? detail.product.value : null;
  const senderName = detail.sender && detail.sender.status === "ok" ? detail.sender.value.name : transfer.senderId;
  const recipientName = detail.recipient && detail.recipient.status === "ok" ? detail.recipient.value.name : transfer.recipientId;
  const recalled = detail.activeRecall.status === "ok";
  const resolvable = transfer.status === "Pending" && recalled;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-caption text-mr-text-muted">Regulator transfer oversight</p>
          <h1 className="mt-1 font-mono text-h1 text-mr-text">{transfer.id}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <TransferStatusBadge status={transfer.status} />
            {recalled ? <Badge tone="danger">Batch under active recall</Badge> : null}
          </div>
        </div>
        {resolvable ? (
          <ActionButton
            label="Resolve recalled transfer"
            variant="danger"
            size="md"
            build={(caller) => buildResolveRecalledTransferMessage({ caller, realmPath: config.realmPath }, transfer.id)}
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
      </div>

      {recalled ? (
        <Notice tone="danger" title="Batch is under an active recall">
          {resolvable
            ? "This pending transfer can be resolved, which cancels it and releases the sender's reserved units."
            : "Acceptance is blocked by the realm while the recall is active. Only a pending transfer can be resolved."}
        </Notice>
      ) : transfer.status === "Pending" ? (
        <Notice tone="neutral" title="No active recall">
          Resolution is only allowed for a pending transfer whose batch is under an active recall. The sender or recipient
          must act instead.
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
                  ? [{ label: "Accepted", value: <span>{formatTimestamp(transfer.acceptedAt)} by <span className="font-mono">{transfer.acceptedBy}</span></span> }]
                  : []),
                ...(transfer.rejectedAt
                  ? [{ label: "Rejected", value: <span>{formatTimestamp(transfer.rejectedAt)} by <span className="font-mono">{transfer.rejectedBy}</span></span> }]
                  : []),
                ...(transfer.cancelledAt
                  ? [{ label: "Cancelled", value: <span>{formatTimestamp(transfer.cancelledAt)} by <span className="font-mono">{transfer.cancelledBy}</span></span> }]
                  : []),
                ...(transfer.status === "Pending" ? [{ label: "Current state", value: "Awaiting the recipient. A transfer does not expire." }] : []),
              ]}
            />
          </CardContent>
        </Card>
      </div>

      <div className="grid gap-4 sm:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-h3">Sender custody</CardTitle>
          </CardHeader>
          <CardContent>
            {detail.senderInventory.status === "ok" ? (
              <DefinitionList
                items={[
                  { label: "Available", value: detail.senderInventory.value.available.toLocaleString("en-US") },
                  { label: "Reserved", value: detail.senderInventory.value.reserved.toLocaleString("en-US") },
                  { label: "Total", value: (detail.senderInventory.value.available + detail.senderInventory.value.reserved).toLocaleString("en-US") },
                ]}
              />
            ) : (
              <p className="text-sm text-mr-text-muted">No inventory position read for the sender.</p>
            )}
          </CardContent>
        </Card>
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-h3">Recipient custody</CardTitle>
          </CardHeader>
          <CardContent>
            {detail.recipientInventory.status === "ok" ? (
              <DefinitionList
                items={[
                  { label: "Available", value: detail.recipientInventory.value.available.toLocaleString("en-US") },
                  { label: "Reserved", value: detail.recipientInventory.value.reserved.toLocaleString("en-US") },
                  { label: "Total", value: (detail.recipientInventory.value.available + detail.recipientInventory.value.reserved).toLocaleString("en-US") },
                ]}
              />
            ) : (
              <p className="text-sm text-mr-text-muted">No inventory position read for the recipient.</p>
            )}
          </CardContent>
        </Card>
      </div>

      {detail.audit.status !== "ok" ? (
        <Card>
          <CardHeader>
            <CardTitle>Audit trail</CardTitle>
          </CardHeader>
          <CardContent>
            {detail.audit.status === "not_found" ? (
              <p className="text-sm text-mr-text-muted">No audit entries recorded for this transfer.</p>
            ) : (
              <ReadFailure result={detail.audit} onRetry={resource.reload} />
            )}
          </CardContent>
        </Card>
      ) : (
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <ShieldAlert aria-hidden className="size-5 text-mr-text-muted" /> Audit trail
            </CardTitle>
          </CardHeader>
          <CardContent>
            <DataTable<AuditRecord>
              columns={[
                { key: "timestamp", header: "Timestamp", render: (record) => <span className="whitespace-nowrap">{formatTimestamp(record.timestamp)}</span> },
                { key: "action", header: "Action", render: (record) => <span className="text-sm">{record.action}</span> },
                {
                  key: "organization",
                  header: "Organization",
                  render: (record) => (record.organizationId ? record.organizationId : <span className="text-mr-text-muted">Regulator</span>),
                },
                { key: "wallet", header: "Wallet", render: (record) => <span className="font-mono text-xs">{record.wallet}</span> },
              ]}
              data={detail.audit.value}
              keyExtractor={(record) => `${record.action}-${record.timestamp ?? ""}-${record.wallet}`}
              emptyTitle="No audit entries recorded for this transfer."
            />
            <p className="mt-3 text-xs text-mr-text-muted">
              Audit is per-transfer only; recall audit for the batch is on the recall detail.
            </p>
          </CardContent>
        </Card>
      )}

      {detail.activeRecall.status === "ok" ? (
        <Link
          href={`/regulator/recalls/${encodeURIComponent(detail.activeRecall.value.recallId)}`}
          className="text-sm font-medium text-mr-brand hover:underline"
        >
          Open recall oversight for {detail.activeRecall.value.recallId}
        </Link>
      ) : (
        <p className="text-xs text-mr-text-muted">
          No active recall is recorded for this batch. Recalls cleared in the past remain on the recall detail page if you
          know the recall ID.
        </p>
      )}
    </div>
  );
}
