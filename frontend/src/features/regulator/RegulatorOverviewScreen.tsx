"use client";

import Link from "next/link";
import {
  ArrowRight,
  ArrowUpRight,
  Building2,
  FileWarning,
  Info,
  Plus,
  TriangleAlert,
} from "lucide-react";
import { DataTable } from "@/components/ui/Table";
import { Stat } from "@/components/ui/DefinitionList";
import { PageHeader, SectionHeader } from "@/components/layout/PageHeader";
import { ActionButton } from "@/features/shared/ActionButton";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure } from "@/features/shared/ReadFailure";
import { DataAsOf, TraversalNotice } from "@/features/shared/TraversalNotice";
import {
  OrganizationStatusBadge,
  SeverityStatusBadge,
  TransferStatusBadge,
} from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { buildApproveOrganizationMessage } from "@/features/blockchain/writes";
import {
  loadAllTransfers,
  loadKnownRecalls,
  type AllTransfers,
  type KnownRecalls,
} from "@/lib/gno/derived";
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
    return (
      <ReadFailure
        result={{ status: "rpc_error", message: resource.state.message }}
        onRetry={resource.reload}
      />
    );
  }

  const { organizations, known, transfers, generatedAt } = resource.state.data;

  if (organizations.status === "not_found") {
    return (
      <Notice tone="warning" title="Organization registry unavailable">
        The realm returned no organization list. This is not the same as an empty registry; retry
        before assuming there are no organizations.
      </Notice>
    );
  }
  if (organizations.status !== "ok")
    return <ReadFailure result={organizations} onRetry={resource.reload} />;

  const all = organizations.value;
  const pending = all.filter((organization) => organization.status === "Pending");
  const active = all.filter((organization) => organization.status === "Active");
  const suspended = all.filter((organization) => organization.status === "Suspended");

  const activeRecalls = known
    ? known.recalls.filter((entry) => entry.recall.status === "Active")
    : [];
  const pendingTransfers = transfers
    ? transfers.transfers.filter((transfer) => transfer.status === "Pending")
    : [];

  return (
    <div className="space-y-9">
      <PageHeader
        title="Overview"
        description="Organization status, recall coverage, and transfer oversight. Every panel is derived from bounded realm reads, not a global index."
        actions={
          <>
            <Link
              href="/regulator/recalls/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-mr-border bg-mr-surface px-4 text-[13px] font-medium text-mr-text transition-colors hover:border-mr-border-strong hover:bg-mr-surface-subtle"
            >
              <TriangleAlert className="h-3.5 w-3.5" aria-hidden="true" /> Issue recall
            </Link>
            <Link
              href="/regulator/organizations/new"
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-mr-text px-4 text-[13px] font-medium text-mr-text-inverse transition-opacity hover:opacity-90"
            >
              <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Register organization
            </Link>
          </>
        }
      />

      {pending.length > 0 ? (
        <Notice
          tone="warning"
          title={`${pending.length} organization${pending.length === 1 ? "" : "s"} awaiting approval`}
        >
          Pending organizations cannot send, receive, or accept custody.{" "}
          <Link href="#pending" className="font-medium underline">
            Review approvals
          </Link>
        </Notice>
      ) : null}

      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Stat
          label="Organizations"
          value={all.length.toLocaleString("en-US")}
          icon={<Building2 />}
          qualifier={`${active.length} active`}
        />
        <Stat
          label="Pending approval"
          value={pending.length.toLocaleString("en-US")}
          qualifier="Not yet able to trade"
        />
        <Stat
          label="Active recalls"
          value={known ? activeRecalls.length.toLocaleString("en-US") : "—"}
          qualifier={known ? "From scanned batches" : "Recall read failed"}
        />
        <Stat
          label="Pending transfers"
          value={transfers ? pendingTransfers.length.toLocaleString("en-US") : "—"}
          qualifier={transfers ? "Across scanned organizations" : "Transfer read failed"}
        />
      </div>

      {suspended.length > 0 ? (
        <p className="text-[12.5px] text-mr-text-subtle">
          {suspended.length} organization{suspended.length === 1 ? " is" : "s are"} suspended.
          Suspended organizations cannot transact.
        </p>
      ) : null}

      <section aria-labelledby="pending" id="pending" className="scroll-mt-24">
        <SectionHeader
          title="Pending approvals"
          description="Newly registered organizations appear here until approved."
          actions={
            <Link
              href="/regulator/organizations"
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
            >
              All organizations
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        />
        <DataTable<Organization>
          columns={[
            {
              key: "name",
              header: "Organization",
              render: (organization) => (
                <Link
                  href={`/regulator/organizations/${encodeURIComponent(organization.id)}`}
                  className="font-medium text-mr-text underline-offset-4 hover:underline"
                >
                  {organization.name}
                </Link>
              ),
            },
            {
              key: "type",
              header: "Type",
              render: (organization) => organization.type,
            },
            {
              key: "status",
              header: "Status",
              render: (organization) => <OrganizationStatusBadge status={organization.status} />,
            },
            {
              key: "wallet",
              header: "Wallet",
              render: (organization) => (
                <span className="font-mono text-[12px]">{organization.wallet}</span>
              ),
            },
            {
              key: "registered",
              header: "Registered",
              render: (organization) => (
                <span className="whitespace-nowrap">
                  {formatTimestamp(organization.registeredAt)}
                </span>
              ),
            },
            {
              key: "actions",
              header: "Actions",
              render: (organization) => (
                <ActionButton
                  label="Approve"
                  variant="primary"
                  build={(caller) =>
                    buildApproveOrganizationMessage(
                      { caller, realmPath: config.realmPath },
                      organization.id,
                    )
                  }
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
      </section>

      <div className="grid gap-10 lg:grid-cols-2">
        <section aria-labelledby="active-recalls">
          <SectionHeader
            title="Active recalls"
            description="Derived from the batches the listed organizations hold."
            actions={
              <Link
                href="/regulator/recalls"
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
              >
                Recalls
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          {known ? <TraversalNotice report={known.report} /> : null}
          {known ? (
            <div className="mt-4">
              <DataTable
                columns={[
                  {
                    key: "recall",
                    header: "Recall",
                    render: (entry) => (
                      <Link
                        href={`/regulator/recalls/${encodeURIComponent(entry.recall.recallId)}`}
                        className="font-mono text-[12px] text-mr-text underline-offset-4 hover:underline"
                      >
                        {entry.recall.recallId}
                      </Link>
                    ),
                  },
                  {
                    key: "batch",
                    header: "Batch",
                    render: (entry) => (
                      <span className="font-mono text-[12px]">{entry.recall.batchId}</span>
                    ),
                  },
                  {
                    key: "severity",
                    header: "Severity",
                    render: (entry) => <SeverityStatusBadge severity={entry.recall.severity} />,
                  },
                  {
                    key: "issued",
                    header: "Issued",
                    render: (entry) => (
                      <span className="whitespace-nowrap">
                        {formatTimestamp(entry.recall.issuedAt)}
                      </span>
                    ),
                  },
                ]}
                data={activeRecalls.slice(0, 5)}
                keyExtractor={(entry) => entry.recall.recallId}
                emptyTitle="No active recalls found in the scanned batches."
                emptyDescription="This is a bounded walk, not a global index."
              />
            </div>
          ) : (
            <p className="mt-3 text-[13px] text-mr-text-muted">Recall read did not complete.</p>
          )}
        </section>

        <section aria-labelledby="pending-transfers">
          <SectionHeader
            title="Pending transfers"
            description="Derived from each organization's transfer list."
            actions={
              <Link
                href="/regulator/transfers"
                className="inline-flex items-center gap-1 text-[12.5px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
              >
                Transfers
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            }
          />
          {transfers ? <TraversalNotice report={transfers.report} /> : null}
          {transfers ? (
            <div className="mt-4">
              <DataTable
                columns={[
                  {
                    key: "transfer",
                    header: "Transfer",
                    render: (transfer) => (
                      <Link
                        href={`/regulator/transfers/${encodeURIComponent(transfer.id)}`}
                        className="font-mono text-[12px] text-mr-text underline-offset-4 hover:underline"
                      >
                        {transfer.id}
                      </Link>
                    ),
                  },
                  {
                    key: "batch",
                    header: "Batch",
                    render: (transfer) => (
                      <span className="font-mono text-[12px]">{transfer.batchId}</span>
                    ),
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
                ]}
                data={pendingTransfers.slice(0, 5)}
                keyExtractor={(transfer) => transfer.id}
                emptyTitle="No pending transfers found in the scanned organizations."
                emptyDescription="This is a bounded walk, not a global index."
              />
            </div>
          ) : (
            <p className="mt-3 text-[13px] text-mr-text-muted">Transfer read did not complete.</p>
          )}
        </section>
      </div>

      <section
        aria-labelledby="limits"
        className="rounded-xl bg-mr-surface-subtle px-5 py-5 ring-1 ring-mr-border"
      >
        <h2 id="limits" className="flex items-center gap-2 text-[14px] font-semibold text-mr-text">
          <Info className="h-4 w-4 text-mr-text-subtle" aria-hidden="true" /> What is not available as
          a global metric
        </h2>
        <ul className="mt-3 grid gap-2 text-[13px] leading-relaxed text-mr-text-muted sm:grid-cols-2">
          {[
            "No global activity feed exists in the realm.",
            "Audit records are read per transfer or per recall, not as one log.",
            "No aggregate acknowledgement or response counter exists; each recall's oversight record is read on its detail page.",
            "Recall dispositions are self-reported by organizations and are not verified by the realm.",
            "Derived panels cover only the reads that succeeded; a coverage notice marks every partial list.",
          ].map((item) => (
            <li key={item} className="flex gap-2">
              <FileWarning className="mt-0.5 h-3.5 w-3.5 flex-none text-mr-text-subtle" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <DataAsOf at={generatedAt} onRefresh={resource.reload} />
    </div>
  );
}
