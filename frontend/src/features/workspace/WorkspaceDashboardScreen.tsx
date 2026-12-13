"use client";

import Link from "next/link";
import { useState } from "react";
import { AlertTriangle, ArrowRight, Package, RotateCcw } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DataTable } from "@/components/ui/Table";
import { Stat } from "@/components/ui/DefinitionList";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure } from "@/features/shared/ReadFailure";
import { DataAsOf, TraversalNotice } from "@/features/shared/TraversalNotice";
import { OrganizationStatusBadge, TransferStatusBadge } from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { useActiveOrg } from "./useActiveOrg";
import { loadInventoryContext, type InventoryContext } from "@/lib/gno/derived";
import type { ReadResult } from "@/lib/gno/adapter";
import type { Organization, Transfer } from "@/lib/types/medrelay";
import { formatTimestamp, shortenAddress } from "@/lib/utils/format";

interface Dashboard {
  inventory: InventoryContext;
  transfers: ReadResult<Transfer[]>;
  organizations: ReadResult<Organization[]>;
  generatedAt: string;
}

async function loadDashboard(reader: ReturnType<typeof useRealm>["reader"], orgId: string): Promise<Dashboard> {
  const [inventory, transfers, organizations] = await Promise.all([
    loadInventoryContext(reader, orgId),
    reader.listTransfersByOrganization(orgId),
    reader.listOrganizations(),
  ]);
  return { inventory, transfers, organizations, generatedAt: new Date().toISOString() };
}

export function WorkspaceDashboardScreen() {
  const org = useActiveOrg();
  const { reader } = useRealm();
  const resource = useResource(
    () => (org ? loadDashboard(reader, org.id) : Promise.reject(new Error("No organization identity."))),
    org?.id ?? "",
  );
  const [now] = useState(() => Date.now());

  if (!org) {
    return <Notice tone="warning" title="No organization identity">The workspace could not resolve your organization.</Notice>;
  }

  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return <ReadFailure result={{ status: "rpc_error", message: resource.state.message }} onRetry={resource.reload} />;
  }

  const { inventory, transfers, organizations, generatedAt } = resource.state.data;
  const held = inventory.held;
  const available = held.reduce((sum, row) => sum + row.position.available, 0);
  const reserved = held.reduce((sum, row) => sum + row.position.reserved, 0);
  const inCustody = held.filter((row) => row.position.available + row.position.reserved > 0);

  const transferRows = transfers.status === "ok" ? transfers.value : [];
  const pending = transferRows.filter((transfer) => transfer.status === "Pending").length;
  const nameById = new Map<string, Organization>();
  if (organizations.status === "ok") {
    for (const organization of organizations.value) nameById.set(organization.id, organization);
  }

  const ninetyDays = 90 * 24 * 60 * 60 * 1000;
  const expiringSoon = inCustody.filter((row) => {
    if (!row.batch?.expiryDate) return false;
    const expiry = new Date(row.batch.expiryDate).getTime();
    return expiry >= now && expiry - now <= ninetyDays;
  }).length;
  const recalledHeld = inCustody.filter((row) => row.batch?.recalled).length;

  const recent = [...transferRows]
    .sort((a, b) => timestamp(b.initiatedAt) - timestamp(a.initiatedAt))
    .slice(0, 5);

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-caption text-mr-brand-strong">Organization workspace</p>
          <h1 className="mt-1 text-h1 text-mr-text">{org.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone="brand">{org.type}</Badge>
            <OrganizationStatusBadge status={org.status} />
            <span className="font-mono text-xs text-mr-text-muted">{shortenAddress(org.wallet)}</span>
            <span className="font-mono text-xs text-mr-text-muted">{org.id}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/app/transfers/new" className="inline-flex h-9 items-center rounded-md bg-mr-brand-strong px-4 text-sm font-medium text-white hover:bg-mr-brand-hover">
            New transfer
          </Link>
          <Link href="/app/inventory" className="inline-flex h-9 items-center rounded-md border border-mr-border bg-mr-surface px-4 text-sm font-medium text-mr-text hover:bg-mr-surface-subtle">
            Inventory
          </Link>
        </div>
      </div>

      {recalledHeld > 0 ? (
        <Notice tone="danger" title={`${recalledHeld} held batch${recalledHeld === 1 ? " is" : "es are"} under active recall`}>
          New transfers and acceptances are blocked for recalled batches.{" "}
          <Link href="/app/recalls" className="font-medium underline">Open recalls</Link>
        </Notice>
      ) : null}

      <DataAsOf at={generatedAt} onRefresh={resource.reload} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Available units" value={available.toLocaleString("en-US")} icon={<Package aria-hidden className="size-4" />} />
        <Stat label="Reserved units" value={reserved.toLocaleString("en-US")} icon={<Package aria-hidden className="size-4" />} />
        <Stat label="Units in custody" value={(available + reserved).toLocaleString("en-US")} qualifier="Available + reserved, from recorded inventory" />
        <Stat label="Pending transfers" value={pending.toLocaleString("en-US")} icon={<RotateCcw aria-hidden className="size-4" />} />
      </div>

      {inventory.report.complete ? null : <TraversalNotice report={inventory.report} />}

      <Card>
        <CardHeader>
          <CardTitle>Batches in custody</CardTitle>
        </CardHeader>
        <CardContent className="grid gap-4 sm:grid-cols-3">
          <div>
            <p className="text-caption text-mr-text-muted">Held batches</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-mr-text">{inCustody.length}</p>
            <p className="mt-1 text-xs text-mr-text-muted">Positions with available + reserved &gt; 0.</p>
          </div>
          <div>
            <p className="text-caption text-mr-text-muted">Expiring within 90 days</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-mr-text">{expiringSoon}</p>
            <p className="mt-1 text-xs text-mr-text-muted">UI derivation from recorded expiry dates.</p>
          </div>
          <div>
            <p className="text-caption text-mr-text-muted">Under active recall</p>
            <p className="mt-1 text-2xl font-semibold tabular-nums text-mr-text">{recalledHeld}</p>
            <p className="mt-1 text-xs text-mr-text-muted">From the batch record&apos;s recalled flag.</p>
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle>Recent transfers</CardTitle>
          <Link href="/app/transfers" className="inline-flex items-center gap-1 text-sm font-medium text-mr-brand hover:underline">
            View all <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          {transfers.status === "not_found" ? (
            <p className="text-sm text-mr-text-muted">No transfers yet.</p>
          ) : transfers.status !== "ok" ? (
            <ReadFailure result={transfers} onRetry={resource.reload} />
          ) : (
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
                { key: "batch", header: "Batch", render: (transfer) => <span className="font-mono text-xs">{transfer.batchId}</span> },
                {
                  key: "counterparty",
                  header: "Counterparty",
                  render: (transfer) => {
                    const otherId = transfer.senderId === org.id ? transfer.recipientId : transfer.senderId;
                    return nameById.get(otherId)?.name ?? otherId;
                  },
                },
                { key: "quantity", header: "Quantity", align: "right", render: (transfer) => transfer.quantity.toLocaleString("en-US") },
                { key: "status", header: "Status", render: (transfer) => <TransferStatusBadge status={transfer.status} /> },
                { key: "initiated", header: "Initiated", render: (transfer) => <span className="whitespace-nowrap">{formatTimestamp(transfer.initiatedAt)}</span> },
              ]}
              data={recent}
              keyExtractor={(transfer) => transfer.id}
              emptyTitle="No transfers yet."
              emptyDescription="Transfers appear here once your organization sends or receives custody."
            />
          )}
        </CardContent>
      </Card>

      <div className="grid gap-4 sm:grid-cols-3">
        <QuickLink href="/app/recalls" icon={<AlertTriangle aria-hidden className="size-4" />} title="Recalls" body="Review recalls affecting your batches." />
        <QuickLink href="/app/inventory" icon={<Package aria-hidden className="size-4" />} title="Inventory" body="See recorded custody by batch." />
        <QuickLink href="/app/transfers/new" icon={<RotateCcw aria-hidden className="size-4" />} title="New transfer" body="Reserve units and offer them to an active organization." />
      </div>
    </div>
  );
}

function QuickLink({ href, icon, title, body }: { href: string; icon: React.ReactNode; title: string; body: string }) {
  return (
    <Link href={href} className="panel block p-4 hover:bg-mr-surface-subtle">
      <div className="flex items-center gap-2 text-mr-text">
        {icon}
        <p className="font-medium">{title}</p>
      </div>
      <p className="mt-1 text-sm text-mr-text-muted">{body}</p>
    </Link>
  );
}

function timestamp(iso: string | null): number {
  if (!iso) return 0;
  const value = new Date(iso).getTime();
  return Number.isNaN(value) ? 0 : value;
}
