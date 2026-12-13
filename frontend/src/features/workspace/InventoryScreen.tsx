"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Package, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent } from "@/components/ui/card";
import { Stat } from "@/components/ui/DefinitionList";
import { Input, Select } from "@/components/ui/input";
import { DataTable } from "@/components/ui/Table";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure } from "@/features/shared/ReadFailure";
import { DataAsOf, TraversalNotice } from "@/features/shared/TraversalNotice";
import { BatchStatusBadge } from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { useActiveOrg } from "./useActiveOrg";
import { isBatchExpired } from "@/lib/utils/batch";
import { loadInventoryContext, type HeldBatch } from "@/lib/gno/derived";

export function InventoryScreen() {
  const org = useActiveOrg();
  const { reader } = useRealm();
  const resource = useResource(
    () => (org ? loadInventoryContext(reader, org.id) : Promise.reject(new Error("No organization identity."))),
    org?.id ?? "",
  );
  const [showZero, setShowZero] = useState(false);
  const [search, setSearch] = useState("");
  const [statusFilter, setStatusFilter] = useState("all");

  const [now] = useState(() => Date.now());
  const data = resource.state.kind === "ok" ? resource.state.data : null;

  const rows = useMemo(() => {
    if (!data) return [];
    const query = search.trim().toLowerCase();
    return data.held
      .filter((row) => {
        const total = row.position.available + row.position.reserved;
        if (!showZero && total <= 0) return false;
        if (query && !row.position.batchId.toLowerCase().includes(query) && !(row.product?.name.toLowerCase().includes(query) ?? false)) return false;
        if (statusFilter === "recalled" && !row.batch?.recalled) return false;
        if (statusFilter === "available" && row.position.available <= 0) return false;
        return true;
      })
      .sort((a, b) => a.position.batchId.localeCompare(b.position.batchId));
  }, [data, showZero, search, statusFilter]);

  if (!org) return <Notice tone="warning" title="No organization identity">The workspace could not resolve your organization.</Notice>;
  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return <ReadFailure result={{ status: "rpc_error", message: resource.state.message }} onRetry={resource.reload} />;
  }
  if (!data) return null;
  if (data.positionsResult.status === "not_found") {
    return (
      <Notice tone="neutral" title="No inventory recorded">
        The realm answered with no inventory positions for {org.name}. Inventory is created when a batch is registered or a
        transfer is accepted.
      </Notice>
    );
  }
  if (data.positionsResult.status !== "ok") return <ReadFailure result={data.positionsResult} onRetry={resource.reload} />;

  const available = data.held.reduce((sum, row) => sum + row.position.available, 0);
  const reserved = data.held.reduce((sum, row) => sum + row.position.reserved, 0);

  return (
    <div className="space-y-5">
      <div>
        <h1 className="text-h1 text-mr-text">Inventory</h1>
        <p className="mt-1 text-body text-mr-text-muted">Recorded custody by batch for {org.name}.</p>
      </div>

      <DataAsOf at={data.report.generatedAt} onRefresh={resource.reload} />

      <div className="grid gap-4 sm:grid-cols-3">
        <Stat label="Available units" value={available.toLocaleString("en-US")} icon={<Package aria-hidden className="size-4" />} />
        <Stat label="Reserved units" value={reserved.toLocaleString("en-US")} icon={<Package aria-hidden className="size-4" />} />
        <Stat label="Total in custody" value={(available + reserved).toLocaleString("en-US")} />
      </div>

      <TraversalNotice report={data.report} />

      <div className="grid gap-3 sm:grid-cols-3">
        <Input placeholder="Search batch or product" value={search} onChange={(event) => setSearch(event.target.value)} aria-label="Search inventory" />
        <Select
          label="Status"
          value={statusFilter}
          onChange={(event) => setStatusFilter(event.target.value)}
          options={[
            { value: "all", label: "All positions" },
            { value: "available", label: "Available to transfer" },
            { value: "recalled", label: "Under active recall" },
          ]}
        />
        <label className="flex items-end gap-2 pb-2 text-sm text-mr-text-muted">
          <input type="checkbox" checked={showZero} onChange={(event) => setShowZero(event.target.checked)} className="h-4 w-4 rounded border-mr-border-strong" />
          Show zero balances
        </label>
      </div>

      {data.held.every((row) => row.position.available + row.position.reserved === 0) ? (
        <Notice tone="neutral" title="No custody recorded yet">
          Inventory is created when a manufacturer registers a batch or when a transfer is accepted.
        </Notice>
      ) : null}

      <DataTable<HeldBatch>
        columns={[
          {
            key: "batch",
            header: "Batch",
            render: (row) => (
              <Link href={`/app/batches/${encodeURIComponent(row.position.batchId)}`} className="font-mono text-xs text-mr-brand hover:underline">
                {row.position.batchId}
              </Link>
            ),
          },
          {
            key: "product",
            header: "Product",
            render: (row) =>
              row.product ? (
                row.product.name
              ) : (
                <span className="text-mr-text-muted" title={row.productError ?? undefined}>
                  Unavailable{row.batch ? ` (${row.batch.productId})` : ""}
                </span>
              ),
          },
          { key: "available", header: "Available", align: "right", render: (row) => row.position.available.toLocaleString("en-US") },
          { key: "reserved", header: "Reserved", align: "right", render: (row) => row.position.reserved.toLocaleString("en-US") },
          {
            key: "total",
            header: "Total",
            align: "right",
            render: (row) => (row.position.available + row.position.reserved).toLocaleString("en-US"),
          },
          {
            key: "recall",
            header: "Status",
            render: (row) => (
              <BatchStatusBadge recalled={Boolean(row.batch?.recalled)} expired={isBatchExpired(row.batch?.expiryDate ?? null, now)} />
            ),
          },
          {
            key: "actions",
            header: "Actions",
            render: (row) =>
              row.position.available > 0 && !row.batch?.recalled && org.status === "Active" ? (
                <Link
                  href={`/app/transfers/new?batch=${encodeURIComponent(row.position.batchId)}`}
                  className="inline-flex items-center gap-1 text-sm font-medium text-mr-brand hover:underline"
                >
                  <RotateCcw aria-hidden className="size-3.5" /> Transfer
                </Link>
              ) : row.batch?.recalled ? (
                <Button variant="ghost" size="sm" disabled title="Transfers are blocked while the batch is under active recall">Transfer</Button>
              ) : (
                <span className="text-xs text-mr-text-muted">—</span>
              ),
          },
        ]}
        data={rows}
        keyExtractor={(row) => row.position.batchId}
        emptyTitle={showZero ? "No inventory positions recorded." : "No positive balances to show."}
        emptyDescription={showZero ? "Inventory is created when a batch is registered or a transfer is accepted." : "Enable “Show zero balances” to see positions that were fully transferred out."}
      />

      <p className="text-xs text-mr-text-muted">
        Cross-organization custody and network-wide remaining quantity are not exposed by the realm.
      </p>
    </div>
  );
}
