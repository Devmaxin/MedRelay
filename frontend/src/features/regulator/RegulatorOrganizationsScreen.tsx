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
import { DataAsOf } from "@/features/shared/TraversalNotice";
import { OrganizationStatusBadge } from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import {
  buildApproveOrganizationMessage,
  buildReactivateOrganizationMessage,
  buildSuspendOrganizationMessage,
} from "@/features/blockchain/writes";
import type { Organization, OrganizationStatus } from "@/lib/types/medrelay";
import { formatTimestamp } from "@/lib/utils/format";

type Scope = "all" | OrganizationStatus;

export function RegulatorOrganizationsScreen() {
  const { reader, config } = useRealm();
  const resource = useResource(() => reader.listOrganizations(), "regulator-organizations");
  const [scope, setScope] = useState<Scope>("all");
  const [search, setSearch] = useState("");

  const organizations = resource.state.kind === "ok" && resource.state.data.status === "ok" ? resource.state.data.value : [];

  const rows = useMemo(() => {
    const query = search.trim().toLowerCase();
    return organizations.filter((organization) => {
      if (scope !== "all" && organization.status !== scope) return false;
      if (!query) return true;
      return (
        organization.name.toLowerCase().includes(query) ||
        organization.id.toLowerCase().includes(query) ||
        organization.wallet.toLowerCase().includes(query)
      );
    });
  }, [organizations, scope, search]);

  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return <ReadFailure result={{ status: "rpc_error", message: resource.state.message }} onRetry={resource.reload} />;
  }

  const result = resource.state.data;
  if (result.status === "not_found") {
    return (
      <Notice tone="warning" title="Organization registry unavailable">
        The realm returned no organization list. This is not the same as an empty registry; retry before assuming there
        are no organizations.
      </Notice>
    );
  }
  if (result.status !== "ok") return <ReadFailure result={result} onRetry={resource.reload} />;

  const all = result.value;
  const counts = {
    Pending: all.filter((organization) => organization.status === "Pending").length,
    Active: all.filter((organization) => organization.status === "Active").length,
    Suspended: all.filter((organization) => organization.status === "Suspended").length,
  };

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-h1 text-mr-text">Organizations</h1>
          <p className="mt-1 text-body text-mr-text-muted">
            {all.length} organization{all.length === 1 ? "" : "s"}: {counts.Active} active, {counts.Pending} pending, {counts.Suspended} suspended.
          </p>
        </div>
        <Link href="/regulator/organizations/new" className="inline-flex h-9 items-center gap-1.5 rounded-md bg-mr-brand-strong px-4 text-sm font-medium text-white hover:bg-mr-brand-hover">
          <Plus aria-hidden className="size-4" /> Register organization
        </Link>
      </div>

      <DataAsOf at={new Date().toISOString()} onRefresh={resource.reload} />

      <Tabs
        tabs={[
          { id: "all", label: `All (${all.length})` },
          { id: "Pending", label: `Pending (${counts.Pending})` },
          { id: "Active", label: `Active (${counts.Active})` },
          { id: "Suspended", label: `Suspended (${counts.Suspended})` },
        ]}
        activeTab={scope}
        onChange={(id) => setScope(id as Scope)}
        variant="pills"
      />

      <Input
        placeholder="Search by name, ID, or wallet"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        aria-label="Search organizations"
        className="max-w-sm"
      />

      {all.length === 0 ? (
        <Card>
          <CardContent className="py-8 text-sm text-mr-text-muted">
            No organizations are registered. Register the first organization to begin the workflow.
          </CardContent>
        </Card>
      ) : null}

      <DataTable<Organization>
        columns={[
          {
            key: "name",
            header: "Name",
            render: (organization) => (
              <Link href={`/regulator/organizations/${encodeURIComponent(organization.id)}`} className="font-medium text-mr-brand hover:underline">
                {organization.name}
              </Link>
            ),
          },
          { key: "id", header: "ID", render: (organization) => <span className="font-mono text-xs">{organization.id}</span> },
          { key: "type", header: "Type", render: (organization) => <Badge tone="brand">{organization.type}</Badge> },
          { key: "status", header: "Status", render: (organization) => <OrganizationStatusBadge status={organization.status} /> },
          { key: "wallet", header: "Wallet", render: (organization) => <span className="font-mono text-xs">{organization.wallet}</span> },
          { key: "registered", header: "Registered", render: (organization) => <span className="whitespace-nowrap">{formatTimestamp(organization.registeredAt)}</span> },
          {
            key: "actions",
            header: "Actions",
            render: (organization) => {
              const transitions =
                organization.status === "Pending"
                  ? [
                      {
                        label: "Approve",
                        variant: "primary" as const,
                        build: buildApproveOrganizationMessage,
                        result: "Active",
                        description: `This makes ${organization.name} active. The wallet ${organization.wallet} is already bound and cannot be changed.`,
                      },
                    ]
                  : organization.status === "Active"
                    ? [
                        {
                          label: "Suspend",
                          variant: "danger" as const,
                          build: buildSuspendOrganizationMessage,
                          result: "Suspended",
                          description: `This suspends ${organization.name}. It cannot send, accept, or act on transfers while suspended.`,
                        },
                      ]
                    : [
                        {
                          label: "Reactivate",
                          variant: "primary" as const,
                          build: buildReactivateOrganizationMessage,
                          result: "Active",
                          description: `This returns ${organization.name} to active status.`,
                        },
                      ];

              return (
                <div className="space-y-2">
                  {transitions.map((transition) => (
                    <ActionButton
                      key={transition.label}
                      label={transition.label}
                      variant={transition.variant}
                      build={(caller) => transition.build({ caller, realmPath: config.realmPath }, organization.id)}
                      readBack={(realmReader) => realmReader.getOrganization(organization.id)}
                      onConfirmed={resource.reload}
                      confirm={{
                        title: `${transition.label} ${organization.name}?`,
                        description: transition.description,
                        confirmText: `${transition.label} organization`,
                        variant: transition.variant === "danger" ? "danger" : "primary",
                      }}
                    />
                  ))}
                  <Link href={`/regulator/organizations/${encodeURIComponent(organization.id)}`} className="text-sm font-medium text-mr-brand hover:underline">
                    View
                  </Link>
                </div>
              );
            },
          },
        ]}
        data={rows}
        keyExtractor={(organization) => organization.id}
        emptyTitle="No organizations match these filters."
        emptyDescription="Clear the search or select another status tab."
      />

      <p className="text-xs text-mr-text-muted">
        There is no organization edit, rename, type change, wallet rotation, or deletion in the realm.
      </p>
    </div>
  );
}
