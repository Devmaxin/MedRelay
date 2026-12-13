"use client";

import Link from "next/link";
import { AlertTriangle, ArrowRight, Building2, Info, Plus, RotateCcw } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Stat } from "@/components/ui/DefinitionList";
import { DataTable } from "@/components/ui/Table";
import { ActionButton } from "@/features/shared/ActionButton";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure } from "@/features/shared/ReadFailure";
import { DataAsOf, TraversalNotice } from "@/features/shared/TraversalNotice";
import { OrganizationStatusBadge, SeverityStatusBadge, TransferStatusBadge } from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { buildApproveOrganizationMessage } from "@/features/blockchain/writes";
import { loadAllTransfers, loadKnownRecalls, type AllTransfers, type KnownRecalls } from "@/lib/gno/derived";
import type { MedRelayReader, ReadResult } from "@/lib/gno/adapter";
import type { Organization } from "@/lib/types/medrelay";
import { formatTimestamp } from "@/lib/utils/format";

interface Overview {
  organizations: ReadResult<Organization[]>;
  known: KnownRecalls | null;
  transfers: AllTransfers | null;
  generatedAt: string;
}

async function loadOverview(reader: MedRelayReader): Promise<Overview> {
  const organizations = await reader.listOrganizations();
  if (organizations.status !== "ok") {
    return { organizations, known: null, transfers: null, generatedAt: new Date().toISOString() };
  }
  const [known, transfers] = await Promise.all([
    loadKnownRecalls(reader, organizations.value),
    loadAllTransfers(reader, organizations.value),
  ]);
  return { organizations, known, transfers, generatedAt: new Date().toISOString() };
}

export function RegulatorOverviewScreen() {
  const { reader, config } = useRealm();
  const resource = useResource(() => loadOverview(reader), "regulator-overview");

  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return <ReadFailure result={{ status: "rpc_error", message: resource.state.message }} onRetry={resource.reload} />;
  }

  const { organizations, known, transfers, generatedAt } = resource.state.data;

  if (organizations.status === "not_found") {
    return (
      <Notice tone="warning" title="Organization registry unavailable">
        The realm returned no organization list. This is not the same as an empty registry; retry before assuming there
        are no organizations.
      </Notice>
    );
  }
  if (organizations.status !== "ok") return <ReadFailure result={organizations} onRetry={resource.reload} />;

  const all = organizations.value;
  const active = all.filter((organization) => organization.status === "Active");
  const pending = all.filter((organization) => organization.status === "Pending");
  const suspended = all.filter((organization) => organization.status === "Suspended");

  const activeRecalls = known ? known.recalls.filter((entry) => entry.recall.status === "Active") : [];
  const pendingTransfers = transfers ? transfers.transfers.filter((transfer) => transfer.status === "Pending") : [];

  return (
    <div className="space-y-6">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <p className="text-caption text-mr-brand-strong">Regulator console</p>
          <h1 className="mt-1 text-h1 text-mr-text">Regulator overview</h1>
          <p className="mt-1 text-body text-mr-text-muted">
            Organization status, derived recall coverage, and derived transfer oversight.
          </p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href="/regulator/organizations/new" className="inline-flex h-9 items-center gap-1.5 rounded-md bg-mr-brand-strong px-4 text-sm font-medium text-white hover:bg-mr-brand-hover">
            <Plus aria-hidden className="size-4" /> Register organization
          </Link>
          <Link href="/regulator/recalls/new" className="inline-flex h-9 items-center gap-1.5 rounded-md border border-mr-border bg-mr-surface px-4 text-sm font-medium text-mr-text hover:bg-mr-surface-subtle">
            <AlertTriangle aria-hidden className="size-4" /> Issue recall
          </Link>
        </div>
      </div>

      <DataAsOf at={generatedAt} onRefresh={resource.reload} />

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Stat label="Total organizations" value={all.length.toLocaleString("en-US")} icon={<Building2 aria-hidden className="size-4" />} />
        <Stat label="Active" value={active.length.toLocaleString("en-US")} />
        <Stat label="Pending" value={pending.length.toLocaleString("en-US")} />
        <Stat label="Suspended" value={suspended.length.toLocaleString("en-US")} />
      </div>

      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle>Pending approvals ({pending.length})</CardTitle>
          <Link href="/regulator/organizations" className="inline-flex items-center gap-1 text-sm font-medium text-mr-brand hover:underline">
            All organizations <ArrowRight aria-hidden className="size-3.5" />
          </Link>
        </CardHeader>
        <CardContent>
          <DataTable<Organization>
            columns={[
              {
                key: "name",
                header: "Organization",
                render: (organization) => (
                  <Link href={`/regulator/organizations/${encodeURIComponent(organization.id)}`} className="font-medium text-mr-brand hover:underline">
                    {organization.name}
                  </Link>
                ),
              },
              { key: "type", header: "Type", render: (organization) => organization.type },
              { key: "status", header: "Status", render: (organization) => <OrganizationStatusBadge status={organization.status} /> },
              { key: "wallet", header: "Wallet", render: (organization) => <span className="font-mono text-xs">{organization.wallet}</span> },
              { key: "registered", header: "Registered", render: (organization) => <span className="whitespace-nowrap">{formatTimestamp(organization.registeredAt)}</span> },
              {
                key: "actions",
                header: "Actions",
                render: (organization) => (
                  <ActionButton
                    label="Approve"
                    variant="primary"
                    build={(caller) => buildApproveOrganizationMessage({ caller, realmPath: config.realmPath }, organization.id)}
                    readBack={(realmReader) => realmReader.getOrganization(organization.id)}
                    onConfirmed={resource.reload}
                    confirm={{
                      title: `Approve ${organization.name}?`,
                      description: `This makes the organization active and able to send, receive, and report on custody. The wallet ${organization.wallet} is already bound and cannot be changed.`,
                      confirmText: "Approve organization",
                      variant: "primary",
                    }}
                  />
                ),
              },
            ]}
            data={pending.slice(0, 5)}
            keyExtractor={(organization) => organization.id}
            emptyTitle="No pending approvals."
            emptyDescription="Newly registered organizations appear here until approved."
          />
        </CardContent>
      </Card>

      <div className="grid gap-4 lg:grid-cols-2">
        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle>Active recalls (derived)</CardTitle>
            <Link href="/regulator/recalls" className="inline-flex items-center gap-1 text-sm font-medium text-mr-brand hover:underline">
              Recalls <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {known ? <TraversalNotice report={known.report} /> : null}
            {known ? (
              <DataTable
                columns={[
                  {
                    key: "recall",
                    header: "Recall",
                    render: (entry) => (
                      <Link href={`/regulator/recalls/${encodeURIComponent(entry.recall.recallId)}`} className="font-mono text-xs text-mr-brand hover:underline">
                        {entry.recall.recallId}
                      </Link>
                    ),
                  },
                  { key: "batch", header: "Batch", render: (entry) => <span className="font-mono text-xs">{entry.recall.batchId}</span> },
                  { key: "severity", header: "Severity", render: (entry) => <SeverityStatusBadge severity={entry.recall.severity} /> },
                  { key: "issued", header: "Issued", render: (entry) => <span className="whitespace-nowrap">{formatTimestamp(entry.recall.issuedAt)}</span> },
                ]}
                data={activeRecalls.slice(0, 5)}
                keyExtractor={(entry) => entry.recall.recallId}
                emptyTitle="No active recalls found in the scanned batches."
                emptyDescription="This is a bounded walk, not a global index."
              />
            ) : null}
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="flex items-center justify-between">
            <CardTitle>Pending transfers (derived)</CardTitle>
            <Link href="/regulator/transfers" className="inline-flex items-center gap-1 text-sm font-medium text-mr-brand hover:underline">
              Transfers <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          </CardHeader>
          <CardContent className="space-y-4">
            {transfers ? <TraversalNotice report={transfers.report} /> : null}
            {transfers ? (
              <DataTable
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
                  { key: "quantity", header: "Quantity", align: "right", render: (transfer) => transfer.quantity.toLocaleString("en-US") },
                  { key: "status", header: "Status", render: (transfer) => <TransferStatusBadge status={transfer.status} /> },
                ]}
                data={pendingTransfers.slice(0, 5)}
                keyExtractor={(transfer) => transfer.id}
                emptyTitle="No pending transfers found in the scanned organizations."
                emptyDescription="This is a bounded walk, not a global index."
              />
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Info aria-hidden className="size-5 text-mr-text-muted" /> What is not available as a global metric
          </CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-2 pl-5 text-sm text-mr-text-muted">
            <li>No global activity feed exists in the realm.</li>
            <li>Audit records are readable per transfer or per recall, not as one global log.</li>
            <li>No aggregate acknowledgement or response counter exists; each recall&apos;s public oversight record is read individually on its detail page.</li>
            <li>Recall dispositions are self-reported by organizations and are not verified by the realm.</li>
            <li>Derived organization, recall, and transfer panels above cover only the reads that succeeded; a coverage notice marks every partial list.</li>
          </ul>
          <p className="mt-3 flex items-center gap-2 text-xs text-mr-text-muted">
            <RotateCcw aria-hidden className="size-3.5" /> Refresh re-runs the same bounded traversal.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
