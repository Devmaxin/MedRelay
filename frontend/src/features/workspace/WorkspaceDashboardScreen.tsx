"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowRight, ArrowUpRight, Package, TriangleAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { DataTable } from "@/components/ui/Table";
import { Stat } from "@/components/ui/DefinitionList";
import { PageHeader, SectionHeader } from "@/components/layout/PageHeader";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure } from "@/features/shared/ReadFailure";
import { DataAsOf, TraversalNotice } from "@/features/shared/TraversalNotice";
import { TransferStatusBadge } from "@/features/shared/StatusBadges";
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
    return (
      <Notice tone="warning" title="No organization identity">
        The workspace could not resolve your organization.
      </Notice>
    );
  }

  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return (
      <ReadFailure
        result={{ status: "rpc_error", message: resource.state.message }}
        onRetry={resource.reload}
      />
    );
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
    <div className="space-y-9">
      <PageHeader
        title={org.name}
        description="Recorded custody, open transfers, and the batches your organization currently holds."
        badges={[
          { label: org.type, tone: "neutral" },
          {
            label: org.status,
            tone:
              org.status === "Active" ? "success" : org.status === "Pending" ? "warning" : "danger",
          },
        ]}
        metadata={[
          { label: "Wallet", value: shortenAddress(org.wallet) },
          { label: "Org ID", value: org.id },
        ]}
        actions={
          <>
            <Link
              href="/app/inventory"
              className="inline-flex h-9 items-center rounded-md border border-mr-border bg-mr-surface px-4 text-[13px] font-medium text-mr-text transition-colors hover:border-mr-border-strong hover:bg-mr-surface-subtle"
            >
              Inventory
            </Link>
            <Link
              href="/app/transfers/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-mr-text px-4 text-[13px] font-medium text-mr-text-inverse transition-opacity hover:opacity-90"
            >
              New transfer
              <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </>
        }
      />

      {recalledHeld > 0 ? (
        <Notice
          tone="danger"
          title={`${recalledHeld} held batch${recalledHeld === 1 ? " is" : "es are"} under active recall`}
        >
          New transfers and acceptances are blocked for recalled batches.{" "}
          <Link href="/app/recalls" className="font-medium underline">
            Open recalls
          </Link>
        </Notice>
      ) : null}

      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="grid w-full gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <Stat label="Available units" value={available.toLocaleString("en-US")} icon={<Package />} />
          <Stat label="Reserved units" value={reserved.toLocaleString("en-US")} icon={<Package />} />
          <Stat
            label="In custody"
            value={(available + reserved).toLocaleString("en-US")}
            qualifier="Available + reserved"
          />
          <Stat label="Pending transfers" value={pending.toLocaleString("en-US")} />
        </div>
      </div>

      {inventory.report.complete ? null : <TraversalNotice report={inventory.report} />}

      <section aria-labelledby="custody">
        <SectionHeader
          title="Batches in custody"
          description="Derived from recorded inventory positions, not a network-wide quantity."
          actions={
            <Link
              href="/app/inventory"
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
            >
              All inventory
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        />
        <dl className="grid grid-cols-1 divide-y divide-mr-border rounded-lg bg-mr-surface px-5 ring-1 ring-mr-border sm:grid-cols-3 sm:divide-x sm:divide-y-0">
          <div className="flex items-baseline justify-between gap-3 py-4 sm:block sm:py-5 sm:pr-6">
            <dt className="text-[12px] text-mr-text-muted">Held batches</dt>
            <dd className="font-display text-[26px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-mr-text sm:mt-1.5">
              {inCustody.length}
            </dd>
            <p className="hidden text-[12px] text-mr-text-subtle sm:mt-1 sm:block">
              Positions with available + reserved &gt; 0
            </p>
          </div>
          <div className="flex items-baseline justify-between gap-3 py-4 sm:block sm:py-5 sm:px-6">
            <dt className="text-[12px] text-mr-text-muted">Expiring within 90 days</dt>
            <dd className="font-display text-[26px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-mr-text sm:mt-1.5">
              {expiringSoon}
            </dd>
            <p className="hidden text-[12px] text-mr-text-subtle sm:mt-1 sm:block">
              Derived from recorded expiry dates
            </p>
          </div>
          <div className="flex items-baseline justify-between gap-3 py-4 sm:block sm:py-5 sm:pl-6">
            <dt className="text-[12px] text-mr-text-muted">Under active recall</dt>
            <dd className="font-display text-[26px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-mr-text sm:mt-1.5">
              {recalledHeld}
            </dd>
            <p className="hidden text-[12px] text-mr-text-subtle sm:mt-1 sm:block">
              From each batch&apos;s recall flag
            </p>
          </div>
        </dl>
      </section>

      <section aria-labelledby="recent">
        <SectionHeader
          title="Recent transfers"
          description="Newest first, from the transfers this organization sent or received."
          actions={
            <Link
              href="/app/transfers"
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
            >
              View all
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        />
        {transfers.status === "not_found" ? (
          <div className="rounded-lg border border-dashed border-mr-border px-5 py-10 text-center">
            <p className="text-[13.5px] font-medium text-mr-text">No transfers yet.</p>
            <p className="mx-auto mt-1 max-w-sm text-[12.5px] text-mr-text-muted">
              Transfers appear here once your organization sends or receives custody.
            </p>
          </div>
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
                  <Link
                    href={`/app/transfers/${encodeURIComponent(transfer.id)}`}
                    className="font-mono text-[12px] text-mr-text underline-offset-4 hover:underline"
                  >
                    {transfer.id}
                  </Link>
                ),
              },
              {
                key: "batch",
                header: "Batch",
                render: (transfer) => <span className="font-mono text-[12px]">{transfer.batchId}</span>,
              },
              {
                key: "counterparty",
                header: "Counterparty",
                render: (transfer) => {
                  const otherId =
                    transfer.senderId === org.id ? transfer.recipientId : transfer.senderId;
                  return nameById.get(otherId)?.name ?? otherId;
                },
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
              {
                key: "initiated",
                header: "Initiated",
                render: (transfer) => (
                  <span className="whitespace-nowrap">{formatTimestamp(transfer.initiatedAt)}</span>
                ),
              },
            ]}
            data={recent}
            keyExtractor={(transfer) => transfer.id}
            emptyTitle="No transfers yet."
            emptyDescription="Transfers appear here once your organization sends or receives custody."
          />
        )}
      </section>

      <nav aria-label="Workspace shortcuts" className="border-t border-mr-border pt-6">
        <ul className="grid gap-1 sm:grid-cols-3">
          {[
            {
              href: "/app/recalls",
              icon: TriangleAlert,
              title: "Recalls",
              body: "Review recalls affecting your batches.",
            },
            {
              href: "/app/inventory",
              icon: Package,
              title: "Inventory",
              body: "See recorded custody by batch.",
            },
            {
              href: "/app/transfers/new",
              icon: ArrowRight,
              title: "New transfer",
              body: "Reserve units and offer them to an approved organization.",
            },
          ].map((link) => {
            const Icon = link.icon;
            return (
              <li key={link.href}>
                <Link
                  href={link.href}
                  className="group flex items-start gap-3 rounded-md px-2 py-3 transition-colors hover:bg-mr-surface-subtle"
                >
                  <Icon className="mt-0.5 h-4 w-4 flex-none text-mr-text-subtle" aria-hidden="true" />
                  <span className="min-w-0">
                    <span className="flex items-center gap-1 text-[13px] font-medium text-mr-text">
                      {link.title}
                      <ArrowUpRight
                        className="h-3 w-3 text-mr-text-subtle opacity-0 transition-opacity group-hover:opacity-100"
                        aria-hidden="true"
                      />
                    </span>
                    <span className="mt-0.5 block text-[12px] leading-relaxed text-mr-text-muted">
                      {link.body}
                    </span>
                  </span>
                </Link>
              </li>
            );
          })}
        </ul>
      </nav>

      <DataAsOf at={generatedAt} onRefresh={resource.reload} />
    </div>
  );
}

function timestamp(iso: string | null): number {
  if (!iso) return 0;
  const value = new Date(iso).getTime();
  return Number.isNaN(value) ? 0 : value;
}
