"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { ActionButton } from "@/features/shared/ActionButton";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure } from "@/features/shared/ReadFailure";
import { DataAsOf, TraversalNotice } from "@/features/shared/TraversalNotice";
import { TransferStatusBadge } from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { buildResolveRecalledTransferMessage } from "@/features/blockchain/writes";
import { loadAllTransfers, mapLimit, TRAVERSAL_CAPS, type AllTransfers } from "@/lib/gno/derived";
import type { MedRelayReader, ReadResult } from "@/lib/gno/adapter";
import type { Batch, Organization, Transfer, TransferStatus } from "@/lib/types/medrelay";
import { formatTimestamp } from "@/lib/utils/format";

interface TransferListData {
  organizations: ReadResult<Organization[]>;
  all: AllTransfers | null;
  batches: Map<string, Batch>;
}

async function loadTransfers(reader: MedRelayReader): Promise<TransferListData> {
  const organizations = await reader.listOrganizations();
  if (organizations.status !== "ok") return { organizations, all: null, batches: new Map() };

  const all = await loadAllTransfers(reader, organizations.value);
  const batchIds = Array.from(new Set(all.transfers.map((transfer) => transfer.batchId))).slice(0, TRAVERSAL_CAPS.batches);
  const reads = await mapLimit(batchIds, TRAVERSAL_CAPS.concurrency, async (batchId) => {
    const result = await reader.getBatch(batchId);
    return result.status === "ok" ? result.value : null;
  });
  const batches = new Map<string, Batch>();
  for (const batch of reads) {
    if (batch) batches.set(batch.id, batch);
  }
  return { organizations, all, batches };
}

type Scope = "all" | TransferStatus;

function timestamp(iso: string | null): number {
  if (!iso) return 0;
  const value = new Date(iso).getTime();
  return Number.isNaN(value) ? 0 : value;
}

export function RegulatorTransfersScreen() {
  const { reader, config } = useRealm();
  const resource = useResource(() => loadTransfers(reader), "regulator-transfers");
  const [scope, setScope] = useState<Scope>("all");
  const [search, setSearch] = useState("");

  const data = resource.state.kind === "ok" ? resource.state.data : null;

  const nameById = useMemo(() => {
    const map = new Map<string, Organization>();
    if (data && data.organizations.status === "ok") {
      for (const organization of data.organizations.value) map.set(organization.id, organization);
    }
    return map;
  }, [data]);

  const transfers = data?.all?.transfers ?? [];

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return transfers
      .filter((transfer) => {
        if (scope !== "all" && transfer.status !== scope) return false;
        if (!query) return true;
        const sender = (nameById.get(transfer.senderId)?.name ?? transfer.senderId).toLowerCase();
        const recipient = (nameById.get(transfer.recipientId)?.name ?? transfer.recipientId).toLowerCase();
        return (
          transfer.id.toLowerCase().includes(query) ||
          transfer.batchId.toLowerCase().includes(query) ||
          transfer.senderId.toLowerCase().includes(query) ||
          transfer.recipientId.toLowerCase().includes(query) ||
          sender.includes(query) ||
          recipient.includes(query)
        );
      })
      .sort((a, b) => timestamp(b.initiatedAt) - timestamp(a.initiatedAt));
  }, [transfers, scope, search, nameById]);

  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return <ReadFailure result={{ status: "rpc_error", message: resource.state.message }} onRetry={resource.reload} />;
  }
  if (!data) return null;
  if (data.organizations.status === "not_found") {
    return (
      <Notice tone="warning" title="Organization registry unavailable">
        The derived transfer list depends on the organization registry and could not be built. Direct transfer lookup is
        available on each transfer detail when you know its ID.
      </Notice>
    );
  }
  if (data.organizations.status !== "ok") return <ReadFailure result={data.organizations} onRetry={resource.reload} />;
  if (!data.all) return null;

  const counts = {
    Pending: transfers.filter((transfer) => transfer.status === "Pending").length,
    Accepted: transfers.filter((transfer) => transfer.status === "Accepted").length,
    Rejected: transfers.filter((transfer) => transfer.status === "Rejected").length,
    Cancelled: transfers.filter((transfer) => transfer.status === "Cancelled").length,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-h1 text-mr-text">Transfers</h1>
          <p className="mt-1 text-body text-mr-text-muted">
            Derived oversight across {data.all.report.scanned} scanned organization{data.all.report.scanned === 1 ? "" : "s"}.
          </p>
        </div>
        <Link href="/regulator/recalls/new" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-mr-border bg-mr-surface px-4 text-sm font-medium text-mr-text hover:bg-mr-surface-subtle">
          <Plus aria-hidden className="size-4" /> Issue recall
        </Link>
      </div>

      <DataAsOf at={data.all.report.generatedAt} onRefresh={resource.reload} />
      <TraversalNotice report={data.all.report} />

      <Tabs
        tabs={[
          { id: "all", label: `All (${transfers.length})` },
          { id: "Pending", label: `Pending (${counts.Pending})` },
          { id: "Accepted", label: `Accepted (${counts.Accepted})` },
          { id: "Rejected", label: `Rejected (${counts.Rejected})` },
          { id: "Cancelled", label: `Cancelled (${counts.Cancelled})` },
        ]}
        activeTab={scope}
        onChange={(id) => setScope(id as Scope)}
        variant="pills"
      />

      <Input
        placeholder="Search transfer, batch, or organization"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        aria-label="Search transfers"
        className="max-w-sm"
      />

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
          { key: "batch", header: "Batch", render: (transfer) => <span className="font-mono text-xs">{transfer.batchId}</span> },
          { key: "sender", header: "Sender", render: (transfer) => nameById.get(transfer.senderId)?.name ?? <span className="font-mono text-xs">{transfer.senderId}</span> },
          { key: "recipient", header: "Recipient", render: (transfer) => nameById.get(transfer.recipientId)?.name ?? <span className="font-mono text-xs">{transfer.recipientId}</span> },
          { key: "quantity", header: "Quantity", align: "right", render: (transfer) => transfer.quantity.toLocaleString("en-US") },
          { key: "status", header: "Status", render: (transfer) => <TransferStatusBadge status={transfer.status} /> },
          { key: "initiated", header: "Initiated", render: (transfer) => <span className="whitespace-nowrap">{formatTimestamp(transfer.initiatedAt)}</span> },
          {
            key: "recall",
            header: "Recall",
            render: (transfer) => (data.batches.get(transfer.batchId)?.recalled ? <Badge tone="danger">Active</Badge> : <span className="text-mr-text-muted">None</span>),
          },
          {
            key: "actions",
            header: "Actions",
            render: (transfer) => {
              const recalled = Boolean(data.batches.get(transfer.batchId)?.recalled);
              return (
                <div className="space-y-2">
                  <Link href={`/regulator/transfers/${encodeURIComponent(transfer.id)}`} className="text-sm font-medium text-mr-brand hover:underline">
                    View
                  </Link>
                  {transfer.status === "Pending" && recalled ? (
                    <ActionButton
                      label="Resolve"
                      variant="danger"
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
              );
            },
          },
        ]}
        data={rows}
        keyExtractor={(transfer) => transfer.id}
        emptyTitle={transfers.length === 0 ? "No transfers found in the scanned organizations." : "No transfers match these filters."}
        emptyDescription="This is a bounded walk, not a global transfer index. Look up a known transfer ID from its detail page."
      />

      <p className="text-xs text-mr-text-muted">
        The realm has no global transfer index. This list dedupes sent and received reads per organization and is incomplete
        if a read fails or a cap is reached.
      </p>
    </div>
  );
}
