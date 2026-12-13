"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { DataTable } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { ActionButton } from "@/features/shared/ActionButton";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure } from "@/features/shared/ReadFailure";
import { DataAsOf, TraversalNotice } from "@/features/shared/TraversalNotice";
import { TransferStatusBadge } from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { useActiveOrg } from "./useActiveOrg";
import {
  buildAcceptTransferMessage,
  buildCancelTransferMessage,
  buildRejectTransferMessage,
} from "@/features/blockchain/writes";
import { mapLimit, TRAVERSAL_CAPS, readErrorMessage } from "@/lib/gno/derived";
import type { MedRelayReader, ReadResult } from "@/lib/gno/adapter";
import type { Batch, Organization, Transfer, TraversalReport } from "@/lib/types/medrelay";
import { formatTimestamp } from "@/lib/utils/format";

interface TransferContext {
  transfers: ReadResult<Transfer[]>;
  organizations: ReadResult<Organization[]>;
  batches: Map<string, Batch>;
  report: TraversalReport;
}

async function loadTransferContext(reader: MedRelayReader, orgId: string): Promise<TransferContext> {
  const [transfers, organizations] = await Promise.all([
    reader.listTransfersByOrganization(orgId),
    reader.listOrganizations(),
  ]);

  const batchIds =
    transfers.status === "ok"
      ? Array.from(new Set(transfers.value.map((transfer) => transfer.batchId))).slice(0, TRAVERSAL_CAPS.batches)
      : [];

  let failures = 0;
  const batches = new Map<string, Batch>();
  if (batchIds.length > 0) {
    const reads = await mapLimit(batchIds, TRAVERSAL_CAPS.concurrency, async (batchId) => {
      const result = await reader.getBatch(batchId);
      if (result.status !== "ok") {
        failures += 1;
        return null;
      }
      return result.value;
    });
    for (const batch of reads) {
      if (batch) batches.set(batch.id, batch);
    }
  }

  const notes: string[] = [];
  if (transfers.status !== "ok") notes.push(`transfer list: ${readErrorMessage(transfers)}`);
  if (organizations.status !== "ok") notes.push(`organization list: ${readErrorMessage(organizations)}`);
  if (failures > 0) notes.push(`${failures} batch record${failures === 1 ? "" : "s"} could not be read`);

  return {
    transfers,
    organizations,
    batches,
    report: {
      generatedAt: new Date().toISOString(),
      complete: notes.length === 0,
      scanned: batchIds.length + 2,
      capped: false,
      failures: notes.length,
      notes,
    },
  };
}

type Scope = "all" | "incoming" | "outgoing" | "pending";

function lastAction(transfer: Transfer): string | null {
  return transfer.cancelledAt ?? transfer.rejectedAt ?? transfer.acceptedAt ?? transfer.initiatedAt;
}

function timestamp(iso: string | null): number {
  if (!iso) return 0;
  const value = new Date(iso).getTime();
  return Number.isNaN(value) ? 0 : value;
}

export function WorkspaceTransfersScreen() {
  const org = useActiveOrg();
  const { reader, config } = useRealm();
  const resource = useResource(
    () => (org ? loadTransferContext(reader, org.id) : Promise.reject(new Error("No organization identity."))),
    org?.id ?? "",
  );
  const [scope, setScope] = useState<Scope>("all");
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const data = resource.state.kind === "ok" ? resource.state.data : null;

  const nameById = useMemo(() => {
    const map = new Map<string, Organization>();
    if (data && data.organizations.status === "ok") {
      for (const organization of data.organizations.value) map.set(organization.id, organization);
    }
    return map;
  }, [data]);

  const rows = useMemo(() => {
    if (!data || !org || data.transfers.status !== "ok") return [];
    const query = search.trim().toLowerCase();
    return data.transfers.value
      .filter((transfer) => {
        const outgoing = transfer.senderId === org.id;
        if (scope === "incoming" && outgoing) return false;
        if (scope === "outgoing" && !outgoing) return false;
        if (scope === "pending" && transfer.status !== "Pending") return false;
        if (statusFilter !== "all" && transfer.status !== statusFilter) return false;
        if (query) {
          const counterparty = (outgoing ? transfer.recipientId : transfer.senderId).toLowerCase();
          const counterpartyName = (nameById.get(outgoing ? transfer.recipientId : transfer.senderId)?.name ?? "").toLowerCase();
          if (
            !transfer.id.toLowerCase().includes(query) &&
            !transfer.batchId.toLowerCase().includes(query) &&
            !counterparty.includes(query) &&
            !counterpartyName.includes(query)
          ) {
            return false;
          }
        }
        return true;
      })
      .sort((a, b) => timestamp(lastAction(b)) - timestamp(lastAction(a)));
  }, [data, org, scope, statusFilter, search, nameById]);

  if (!org) return <Notice tone="warning" title="No organization identity">The workspace could not resolve your organization.</Notice>;
  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return <ReadFailure result={{ status: "rpc_error", message: resource.state.message }} onRetry={resource.reload} />;
  }
  if (!data) return null;
  if (data.transfers.status === "not_found") {
    return (
      <Notice tone="neutral" title="No transfers recorded">
        The realm answered with no transfers for {org.name}. Initiate a transfer from inventory or the dashboard.
      </Notice>
    );
  }
  if (data.transfers.status !== "ok") return <ReadFailure result={data.transfers} onRetry={resource.reload} />;

  const active = org.status === "Active";
  const all = data.transfers.value;
  const activeCount = all.filter((transfer) => transfer.status === "Pending").length;

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-h1 text-mr-text">Transfers</h1>
          <p className="mt-1 text-body text-mr-text-muted">
            {all.length} transfer{all.length === 1 ? "" : "s"} for {org.name}, {activeCount} pending.
          </p>
        </div>
        <Link
          href="/app/transfers/new"
          className="inline-flex h-9 items-center gap-1.5 rounded-md bg-mr-brand-strong px-4 text-sm font-medium text-white hover:bg-mr-brand-hover"
        >
          <Plus aria-hidden className="size-4" /> New transfer
        </Link>
      </div>

      <DataAsOf at={data.report.generatedAt} onRefresh={resource.reload} />
      <TraversalNotice report={data.report} />

      <Tabs
        tabs={[
          { id: "all", label: "All" },
          { id: "incoming", label: "Incoming" },
          { id: "outgoing", label: "Outgoing" },
          { id: "pending", label: "Pending" },
        ]}
        activeTab={scope}
        onChange={(id) => setScope(id as Scope)}
        variant="pills"
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Input
          placeholder="Search ID, batch, or counterparty"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search transfers"
        />
        <Select
          label="Status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          options={[
            { value: "all", label: "All statuses" },
            { value: "Pending", label: "Pending" },
            { value: "Accepted", label: "Accepted" },
            { value: "Rejected", label: "Rejected" },
            { value: "Cancelled", label: "Cancelled" },
          ]}
        />
      </div>

      <DataTable<Transfer>
        columns={[
          {
            key: "direction",
            header: "Direction",
            render: (transfer) => (
              <Badge tone={transfer.senderId === org.id ? "neutral" : "info"}>
                {transfer.senderId === org.id ? "Outgoing" : "Incoming"}
              </Badge>
            ),
          },
          {
            key: "id",
            header: "Transfer",
            render: (transfer) => (
              <Link href={`/app/transfers/${encodeURIComponent(transfer.id)}`} className="font-mono text-xs text-mr-brand hover:underline">
                {transfer.id}
              </Link>
            ),
          },
          {
            key: "batch",
            header: "Batch",
            render: (transfer) => (
              <Link href={`/app/batches/${encodeURIComponent(transfer.batchId)}`} className="font-mono text-xs text-mr-brand hover:underline">
                {transfer.batchId}
              </Link>
            ),
          },
          {
            key: "counterparty",
            header: "Counterparty",
            render: (transfer) => {
              const otherId = transfer.senderId === org.id ? transfer.recipientId : transfer.senderId;
              return nameById.get(otherId)?.name ?? <span className="font-mono text-xs">{otherId}</span>;
            },
          },
          { key: "quantity", header: "Quantity", align: "right", render: (transfer) => transfer.quantity.toLocaleString("en-US") },
          {
            key: "status",
            header: "Status",
            render: (transfer) => (
              <div className="flex flex-wrap items-center gap-1.5">
                <TransferStatusBadge status={transfer.status} />
                {data.batches.get(transfer.batchId)?.recalled ? <Badge tone="danger">Batch recalled</Badge> : null}
              </div>
            ),
          },
          {
            key: "lastAction",
            header: "Last action",
            render: (transfer) => <span className="whitespace-nowrap">{formatTimestamp(lastAction(transfer))}</span>,
          },
          {
            key: "actions",
            header: "Actions",
            render: (transfer) => {
              const incoming = transfer.recipientId === org.id;
              const outgoing = transfer.senderId === org.id;
              const pending = transfer.status === "Pending";
              const recalled = Boolean(data.batches.get(transfer.batchId)?.recalled);

              if (!pending) {
                return (
                  <Link href={`/app/transfers/${encodeURIComponent(transfer.id)}`} className="text-sm font-medium text-mr-brand hover:underline">
                    View
                  </Link>
                );
              }

              return (
                <div className="space-y-2">
                  {incoming ? (
                    <>
                      <ActionButton
                        label="Accept"
                        build={(caller) => buildAcceptTransferMessage({ caller, realmPath: config.realmPath }, transfer.id)}
                        readBack={(realmReader) => realmReader.getTransfer(transfer.id)}
                        onConfirmed={resource.reload}
                        blocker={
                          !active
                            ? `Your organization is ${org.status}; accept requires an active organization.`
                            : recalled
                              ? "The batch is under an active recall, so acceptance is blocked by the realm."
                              : null
                        }
                        confirm={{
                          title: `Accept transfer ${transfer.id}?`,
                          description: `${transfer.quantity.toLocaleString("en-US")} units move from ${nameById.get(transfer.senderId)?.name ?? transfer.senderId} to your inventory. This is final and cannot be undone.`,
                          confirmText: "Accept transfer",
                          variant: "primary",
                        }}
                        variant="primary"
                      />
                      <ActionButton
                        label="Reject"
                        build={(caller) => buildRejectTransferMessage({ caller, realmPath: config.realmPath }, transfer.id)}
                        readBack={(realmReader) => realmReader.getTransfer(transfer.id)}
                        onConfirmed={resource.reload}
                        blocker={!active ? `Your organization is ${org.status}; reject requires an active organization.` : null}
                        confirm={{
                          title: `Reject transfer ${transfer.id}?`,
                          description: "The reserved units return to the sender's available balance. This is final.",
                          confirmText: "Reject transfer",
                          variant: "danger",
                        }}
                        variant="danger"
                      />
                    </>
                  ) : outgoing ? (
                    <ActionButton
                      label="Cancel"
                      build={(caller) => buildCancelTransferMessage({ caller, realmPath: config.realmPath }, transfer.id)}
                      readBack={(realmReader) => realmReader.getTransfer(transfer.id)}
                      onConfirmed={resource.reload}
                      blocker={!active ? `Your organization is ${org.status}; cancel requires an active organization.` : null}
                      confirm={{
                        title: `Cancel transfer ${transfer.id}?`,
                        description: "The reserved units return to your available balance. This is final.",
                        confirmText: "Cancel transfer",
                        variant: "danger",
                      }}
                      variant="danger"
                    />
                  ) : null}
                </div>
              );
            },
          },
        ]}
        data={rows}
        keyExtractor={(transfer) => transfer.id}
        emptyTitle={all.length === 0 ? "No transfers yet." : "No transfers match these filters."}
        emptyDescription={
          all.length === 0
            ? "Transfers appear here once your organization sends or receives custody."
            : "Clear the search or filters to see every transfer."
        }
      />

      <p className="flex items-center gap-2 text-xs text-mr-text-muted">
        <RotateCcw aria-hidden className="size-3.5" /> This list is only your organization&apos;s transfers. The realm exposes no global transfer index.
      </p>
    </div>
  );
}
