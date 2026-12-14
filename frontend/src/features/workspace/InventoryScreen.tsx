"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ArrowLeftRight, Package, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Stat } from "@/components/ui/DefinitionList";
import { Input, Select } from "@/components/ui/input";
import { DataTable } from "@/components/ui/Table";
import { PageHeader } from "@/components/layout/PageHeader";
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
    () =>
      org
        ? loadInventoryContext(reader, org.id)
        : Promise.reject(new Error("No organization identity.")),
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
        if (
          query &&
          !row.position.batchId.toLowerCase().includes(query) &&
          !(row.product?.name.toLowerCase().includes(query) ?? false)
        )
          return false;
        if (statusFilter === "recalled" && !row.batch?.recalled) return false;
        if (statusFilter === "available" && row.position.available <= 0) return false;
        return true;
      })
      .sort((a, b) => a.position.batchId.localeCompare(b.position.batchId));
  }, [data, showZero, search, statusFilter]);

  if (!org)
    return (
      <Notice tone="warning" title="No organization identity">
        The workspace could not resolve your organization.
      </Notice>
    );
  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return (
      <ReadFailure
        result={{ status: "rpc_error", message: resource.state.message }}
        onRetry={resource.reload}
      />
    );
  }
  if (!data) return null;
  if (data.positionsResult.status === "not_found") {
    return (
      <div className="space-y-8">
        <PageHeader
          title="Inventory"
          description={`Recorded custody by batch for ${org.name}.`}
        />
        <Notice tone="neutral" title="No inventory recorded">
          The realm answered with no inventory positions for {org.name}. Inventory is created when
          a batch is registered or a transfer is accepted.
        </Notice>
      </div>
    );
  }
  if (data.positionsResult.status !== "ok")
    return <ReadFailure result={data.positionsResult} onRetry={resource.reload} />;

  const available = data.held.reduce((sum, row) => sum + row.position.available, 0);
  const reserved = data.held.reduce((sum, row) => sum + row.position.reserved, 0);
  const allZero = data.held.every((row) => row.position.available + row.position.reserved === 0);

  return (
    <div className="space-y-8">
      <PageHeader
        title="Inventory"
        description={`Recorded custody by batch for ${org.name}. Positions come from batch registration and accepted transfers.`}
        metadata={[
          { label: "Organization", value: org.name },
          { label: "Wallet", value: org.wallet },
        ]}
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat label="Available units" value={available.toLocaleString("en-US")} icon={<Package />} />
        <Stat label="Reserved units" value={reserved.toLocaleString("en-US")} icon={<Package />} />
        <Stat
          label="Total in custody"
          value={(available + reserved).toLocaleString("en-US")}
          qualifier="Available + reserved"
        />
      </div>

      <TraversalNotice report={data.report} />

      <section aria-labelledby="positions">
        <div className="flex flex-col gap-3 border-b border-mr-border pb-3 sm:flex-row sm:items-end sm:justify-between">
          <h2
            id="positions"
            className="text-[17px] font-semibold tracking-[-0.015em] text-mr-text"
          >
            Custody positions
          </h2>
          <span className="font-mono text-[12px] text-mr-text-subtle">
            {rows.length} position{rows.length === 1 ? "" : "s"}
          </span>
        </div>

        <div className="mt-4 flex flex-col gap-3 lg:flex-row lg:items-end">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mr-text-subtle"
              aria-hidden="true"
            />
            <Input
              placeholder="Search batch or product"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Search inventory"
              className="pl-9"
            />
          </div>
          <div className="lg:w-56">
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
          </div>
          <label className="flex h-10 items-center gap-2 text-[12.5px] text-mr-text-muted">
            <input
              type="checkbox"
              checked={showZero}
              onChange={(event) => setShowZero(event.target.checked)}
              className="h-4 w-4 rounded border-mr-border-strong"
            />
            Show zero balances
          </label>
        </div>

        {allZero && !showZero ? (
          <div className="mt-4">
            <Notice tone="neutral" title="No positive balances to show">
              Inventory is created when a manufacturer registers a batch or when a transfer is
              accepted. Enable “Show zero balances” to see positions that were fully transferred out.
            </Notice>
          </div>
        ) : null}

        <div className="mt-4">
          <DataTable<HeldBatch>
            columns={[
              {
                key: "batch",
                header: "Batch",
                render: (row) => (
                  <Link
                    href={`/app/batches/${encodeURIComponent(row.position.batchId)}`}
                    className="font-mono text-[12px] text-mr-text underline-offset-4 hover:underline"
                  >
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
              {
                key: "available",
                header: "Available",
                align: "right",
                render: (row) => row.position.available.toLocaleString("en-US"),
              },
              {
                key: "reserved",
                header: "Reserved",
                align: "right",
                render: (row) => row.position.reserved.toLocaleString("en-US"),
              },
              {
                key: "total",
                header: "Total",
                align: "right",
                render: (row) =>
                  (row.position.available + row.position.reserved).toLocaleString("en-US"),
              },
              {
                key: "recall",
                header: "Status",
                render: (row) => (
                  <BatchStatusBadge
                    recalled={Boolean(row.batch?.recalled)}
                    expired={isBatchExpired(row.batch?.expiryDate ?? null, now)}
                  />
                ),
              },
              {
                key: "actions",
                header: "Actions",
                render: (row) =>
                  row.position.available > 0 && !row.batch?.recalled && org.status === "Active" ? (
                    <Link
                      href={`/app/transfers/new?batch=${encodeURIComponent(row.position.batchId)}`}
                      className="inline-flex items-center gap-1 text-[12.5px] font-medium text-mr-text transition-colors hover:text-mr-brand-text"
                    >
                      <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" /> Transfer
                    </Link>
                  ) : row.batch?.recalled ? (
                    <Button
                      variant="ghost"
                      size="sm"
                      disabled
                      title="Transfers are blocked while the batch is under active recall"
                    >
                      Transfer
                    </Button>
                  ) : (
                    <span className="text-[12px] text-mr-text-muted">—</span>
                  ),
              },
            ]}
            data={rows}
            keyExtractor={(row) => row.position.batchId}
            emptyTitle={showZero ? "No inventory positions recorded." : "No positive balances to show."}
            emptyDescription={
              showZero
                ? "Inventory is created when a batch is registered or a transfer is accepted."
                : "Enable “Show zero balances” to see positions that were fully transferred out."
            }
          />
        </div>
      </section>

      <p className="border-t border-mr-border pt-4 text-[12px] leading-relaxed text-mr-text-subtle">
        Cross-organization custody and network-wide remaining quantity are not exposed by the realm.
        Each position reflects only what this organization has on record.
      </p>

      <DataAsOf at={data.report.generatedAt} onRefresh={resource.reload} />
    </div>
  );
}
