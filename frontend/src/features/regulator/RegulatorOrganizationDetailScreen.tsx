"use client";

import Link from "next/link";
import { ArrowUpRight, Building2, ClipboardList, Layers, Package, ArrowLeftRight } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { CopyId } from "@/components/ui/CopyId";
import { DefinitionList, Stat } from "@/components/ui/DefinitionList";
import { DataTable } from "@/components/ui/Table";
import { PageHeader, SectionHeader } from "@/components/layout/PageHeader";
import { ActionButton } from "@/features/shared/ActionButton";
import { LoadingPanel } from "@/features/shared/PageState";
import { ReadFailure, NotFoundPanel } from "@/features/shared/ReadFailure";
import { TraversalNotice } from "@/features/shared/TraversalNotice";
import {
  OrganizationStatusBadge,
  RecallStatusBadge,
  SeverityStatusBadge,
  TransferStatusBadge,
} from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import {
  buildApproveOrganizationMessage,
  buildReactivateOrganizationMessage,
  buildSuspendOrganizationMessage,
} from "@/features/blockchain/writes";
import {
  loadInventoryContext,
  loadManufacturerBatches,
  loadOrgRecalls,
  type InventoryContext,
  type ManufacturerBatches,
  type OrgRecalls,
} from "@/lib/gno/derived";
import type { MedRelayReader, ReadResult } from "@/lib/gno/adapter";
import type { Organization, Transfer } from "@/lib/types/medrelay";
import { formatCalendarDate, formatTimestamp } from "@/lib/utils/format";

interface OrgDetail {
  organization: ReadResult<Organization>;
  organizations: ReadResult<Organization[]> | null;
  inventory: InventoryContext | null;
  transfers: ReadResult<Transfer[]> | null;
  batches: ManufacturerBatches | null;
  recalls: OrgRecalls | null;
}

async function loadOrganization(reader: MedRelayReader, orgId: string): Promise<OrgDetail> {
  const organization = await reader.getOrganization(orgId);
  if (organization.status !== "ok") {
    return {
      organization,
      organizations: null,
      inventory: null,
      transfers: null,
      batches: null,
      recalls: null,
    };
  }

  const [organizations, inventory, transfers] = await Promise.all([
    reader.listOrganizations(),
    loadInventoryContext(reader, orgId),
    reader.listTransfersByOrganization(orgId),
  ]);

  const batches =
    organization.value.type === "Manufacturer"
      ? await loadManufacturerBatches(reader, orgId)
      : null;
  const recalls = await loadOrgRecalls(reader, orgId);

  return { organization, organizations, inventory, transfers, batches, recalls };
}

export function RegulatorOrganizationDetailScreen({ organizationId }: { organizationId: string }) {
  const { reader, config } = useRealm();
  const resource = useResource(() => loadOrganization(reader, organizationId), organizationId);

  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return (
      <ReadFailure
        result={{ status: "rpc_error", message: resource.state.message }}
        onRetry={resource.reload}
      />
    );
  }

  const detail = resource.state.data;
  if (detail.organization.status === "not_found") {
    return (
      <NotFoundPanel
        title={`No organization with ID “${organizationId}” exists.`}
        description="Check the organization ID and the configured chain."
        actionLabel="Refresh"
        onAction={resource.reload}
      />
    );
  }
  if (detail.organization.status !== "ok")
    return <ReadFailure result={detail.organization} onRetry={resource.reload} />;

  const organization = detail.organization.value;
  const nameById = new Map<string, Organization>();
  if (detail.organizations && detail.organizations.status === "ok") {
    for (const entry of detail.organizations.value) nameById.set(entry.id, entry);
  }
  nameById.set(organization.id, organization);

  const productName = new Map<string, string>();
  if (detail.batches) {
    for (const product of detail.batches.products) productName.set(product.id, product.name);
  }

  const heldBatches = detail.inventory
    ? detail.inventory.held.filter((row) => row.position.available + row.position.reserved > 0).length
    : null;

  return (
    <div className="space-y-9">
      <PageHeader
        title={organization.name}
        description={`${organization.type} organization, registered ${formatTimestamp(organization.registeredAt)}.`}
        badges={[
          { label: organization.type, tone: "neutral" },
          {
            label: organization.status,
            tone:
              organization.status === "Active"
                ? "success"
                : organization.status === "Pending"
                  ? "warning"
                  : "danger",
          },
        ]}
        metadata={[
          { label: "Org ID", value: organization.id },
          { label: "Wallet", value: organization.wallet },
        ]}
        actions={
          organization.status === "Pending" ? (
            <ActionButton
              label="Approve organization"
              variant="primary"
              size="md"
              build={(caller) =>
                buildApproveOrganizationMessage({ caller, realmPath: config.realmPath }, organization.id)
              }
              readBack={(realmReader) => realmReader.getOrganization(organization.id)}
              onConfirmed={resource.reload}
              confirm={{
                title: `Approve ${organization.name}?`,
                description:
                  "This makes the organization active and able to send, receive, and report on custody.",
                confirmText: "Approve organization",
                variant: "primary",
              }}
            />
          ) : organization.status === "Active" ? (
            <ActionButton
              label="Suspend organization"
              variant="danger"
              size="md"
              build={(caller) =>
                buildSuspendOrganizationMessage({ caller, realmPath: config.realmPath }, organization.id)
              }
              readBack={(realmReader) => realmReader.getOrganization(organization.id)}
              onConfirmed={resource.reload}
              confirm={{
                title: `Suspend ${organization.name}?`,
                description:
                  "A suspended organization cannot send, accept, or act on transfers. Existing records remain public.",
                confirmText: "Suspend organization",
                variant: "danger",
              }}
            />
          ) : (
            <ActionButton
              label="Reactivate organization"
              variant="primary"
              size="md"
              build={(caller) =>
                buildReactivateOrganizationMessage({ caller, realmPath: config.realmPath }, organization.id)
              }
              readBack={(realmReader) => realmReader.getOrganization(organization.id)}
              onConfirmed={resource.reload}
              confirm={{
                title: `Reactivate ${organization.name}?`,
                description: "This returns the organization to active status.",
                confirmText: "Reactivate organization",
                variant: "primary",
              }}
            />
          )
        }
      />

      <div className="grid gap-3 sm:grid-cols-3">
        <Stat
          label="Products"
          value={detail.batches ? detail.batches.products.length.toLocaleString("en-US") : "—"}
          icon={<Layers />}
          qualifier={detail.batches ? undefined : "Not a manufacturer"}
        />
        <Stat
          label="Batches held"
          value={heldBatches !== null ? heldBatches.toLocaleString("en-US") : "—"}
          icon={<Package />}
          qualifier="Available + reserved > 0"
        />
        <Stat
          label="Affected recalls"
          value={detail.recalls ? detail.recalls.recalls.length.toLocaleString("en-US") : "—"}
          icon={<ClipboardList />}
        />
      </div>

      <section aria-labelledby="profile">
        <h2 id="profile" className="flex items-center gap-2 text-caption text-mr-text-subtle">
          <Building2 className="h-3.5 w-3.5" aria-hidden="true" /> Profile
        </h2>
        <div className="mt-3 max-w-3xl">
          <DefinitionList
            items={[
              { label: "Organization ID", value: organization.id, mono: true },
              { label: "Name", value: organization.name },
              { label: "Type", value: organization.type },
              { label: "Status", value: <OrganizationStatusBadge status={organization.status} /> },
              { label: "Wallet", value: organization.wallet, mono: true },
              { label: "Registered at", value: formatTimestamp(organization.registeredAt) },
              { label: "Registered by", value: organization.registeredBy, mono: true },
            ]}
          />
        </div>
        <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 border-t border-mr-border pt-4">
          <CopyId value={organization.id} label="Organization ID" />
          <CopyId value={organization.wallet} label="Wallet" />
        </div>
      </section>

      {detail.batches ? (
        <section aria-labelledby="batches" className="border-t border-mr-border pt-8">
          <SectionHeader
            title="Products and batches"
            description="Registered by this manufacturer."
          />
          <TraversalNotice report={detail.batches.report} />
          <div className="mt-4">
            {detail.batches.productResult.status === "not_found" ? (
              <p className="rounded-lg border border-dashed border-mr-border px-4 py-6 text-[13px] text-mr-text-muted">
                No products registered.
              </p>
            ) : detail.batches.productResult.status !== "ok" ? (
              <ReadFailure result={detail.batches.productResult} onRetry={resource.reload} />
            ) : (
              <DataTable
                columns={[
                  {
                    key: "batch",
                    header: "Batch",
                    render: (batch) => (
                      <span className="font-mono text-[12px]">{batch.id}</span>
                    ),
                  },
                  {
                    key: "product",
                    header: "Product",
                    render: (batch) => productName.get(batch.productId) ?? batch.productId,
                  },
                  {
                    key: "lot",
                    header: "Lot",
                    render: (batch) => <span className="font-mono text-[12px]">{batch.lotNumber}</span>,
                  },
                  {
                    key: "manufacture",
                    header: "Manufacture",
                    render: (batch) => formatCalendarDate(batch.manufactureDate),
                  },
                  {
                    key: "expiry",
                    header: "Expiry",
                    render: (batch) => formatCalendarDate(batch.expiryDate),
                  },
                  {
                    key: "quantity",
                    header: "Initial quantity",
                    align: "right",
                    render: (batch) => batch.initialQuantity.toLocaleString("en-US"),
                  },
                  {
                    key: "recalled",
                    header: "Recall",
                    render: (batch) =>
                      batch.recalled ? (
                        <Badge tone="danger">Recalled</Badge>
                      ) : (
                        <Badge tone="success">None</Badge>
                      ),
                  },
                ]}
                data={detail.batches.batches}
                keyExtractor={(batch) => batch.id}
                emptyTitle="No batches registered."
              />
            )}
          </div>
        </section>
      ) : null}

      <div className="grid gap-10 border-t border-mr-border pt-8 lg:grid-cols-2">
        <section aria-labelledby="inventory">
          <h2 id="inventory" className="flex items-center gap-2 text-caption text-mr-text-subtle">
            <Package className="h-3.5 w-3.5" aria-hidden="true" /> Inventory
          </h2>
          <div className="mt-3 space-y-4">
            {detail.inventory ? (
              <>
                <TraversalNotice report={detail.inventory.report} />
                {detail.inventory.positionsResult.status === "not_found" ? (
                  <p className="text-[13px] text-mr-text-muted">No inventory positions recorded.</p>
                ) : detail.inventory.positionsResult.status !== "ok" ? (
                  <ReadFailure result={detail.inventory.positionsResult} onRetry={resource.reload} />
                ) : (
                  <DataTable
                    columns={[
                      {
                        key: "batch",
                        header: "Batch",
                        render: (row) => (
                          <span className="font-mono text-[12px]">{row.position.batchId}</span>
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
                        key: "recalled",
                        header: "Recall",
                        render: (row) =>
                          row.batch?.recalled ? (
                            <Badge tone="danger">Recalled</Badge>
                          ) : (
                            <Badge tone="success">None</Badge>
                          ),
                      },
                    ]}
                    data={detail.inventory.held}
                    keyExtractor={(row) => row.position.batchId}
                    emptyTitle="No inventory positions recorded."
                  />
                )}
              </>
            ) : null}
          </div>
        </section>

        <section aria-labelledby="transfers">
          <h2 id="transfers" className="flex items-center gap-2 text-caption text-mr-text-subtle">
            <ArrowLeftRight className="h-3.5 w-3.5" aria-hidden="true" /> Transfers
          </h2>
          <div className="mt-3">
            {detail.transfers ? (
              detail.transfers.status === "not_found" ? (
                <p className="text-[13px] text-mr-text-muted">No transfers recorded.</p>
              ) : detail.transfers.status !== "ok" ? (
                <ReadFailure result={detail.transfers} onRetry={resource.reload} />
              ) : (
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
                      key: "counterparty",
                      header: "Counterparty",
                      render: (transfer) => {
                        const otherId =
                          transfer.senderId === organization.id
                            ? transfer.recipientId
                            : transfer.senderId;
                        return (
                          nameById.get(otherId)?.name ?? (
                            <span className="font-mono text-[12px]">{otherId}</span>
                          )
                        );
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
                  ]}
                  data={detail.transfers.value.slice(0, 10)}
                  keyExtractor={(transfer) => transfer.id}
                  emptyTitle="No transfers recorded."
                />
              )
            ) : null}
            {detail.transfers && detail.transfers.status === "ok" && detail.transfers.value.length > 10 ? (
              <Link
                href="/regulator/transfers"
                className="mt-3 inline-flex items-center gap-1 text-[12.5px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
              >
                All transfers
                <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            ) : null}
          </div>
        </section>
      </div>

      <section aria-labelledby="recalls" className="border-t border-mr-border pt-8">
        <SectionHeader
          title="Recalls affecting this organization"
          description="A recall applies when the organization holds units or appears on an accepted transfer of the batch."
        />
        {detail.recalls ? (
          <>
            <TraversalNotice report={detail.recalls.report} />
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
                    key: "status",
                    header: "Status",
                    render: (entry) => <RecallStatusBadge status={entry.recall.status} />,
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
                data={detail.recalls.recalls}
                keyExtractor={(entry) => entry.recall.recallId}
                emptyTitle="No recalls affect this organization."
                emptyDescription="A recall applies when the organization holds units or appears on an accepted transfer of the batch."
              />
            </div>
          </>
        ) : null}
      </section>

      <p className="border-t border-mr-border pt-4 text-[12px] leading-relaxed text-mr-text-subtle">
        There is no organization-wide audit and no global recall index. Sections derived from
        traversals are marked partial when a read fails or a cap is reached.
      </p>
    </div>
  );
}
