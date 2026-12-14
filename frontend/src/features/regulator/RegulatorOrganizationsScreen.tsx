"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Plus, Search } from "lucide-react";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { PageHeader } from "@/components/layout/PageHeader";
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

  const organizations = useMemo(() => {
    const state = resource.state;
    return state.kind === "ok" && state.data.status === "ok" ? state.data.value : [];
  }, [resource.state]);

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
    return (
      <ReadFailure
        result={{ status: "rpc_error", message: resource.state.message }}
        onRetry={resource.reload}
      />
    );
  }

  const result = resource.state.data;
  if (result.status === "not_found") {
    return (
      <Notice tone="warning" title="Organization registry unavailable">
        The realm returned no organization list. This is not the same as an empty registry; retry
        before assuming there are no organizations.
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
    <div className="space-y-7">
      <PageHeader
        title="Organizations"
        description={`${all.length} organization${all.length === 1 ? "" : "s"} · ${counts.Active} active · ${counts.Pending} pending · ${counts.Suspended} suspended.`}
        actions={
          <Link
            href="/regulator/organizations/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-mr-text px-4 text-[13px] font-medium text-mr-text-inverse transition-opacity hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Register organization
          </Link>
        }
      />

      <div className="flex flex-col gap-4 border-b border-mr-border pb-4 lg:flex-row lg:items-center lg:justify-between">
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
        <div className="relative lg:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mr-text-subtle"
            aria-hidden="true"
          />
          <Input
            placeholder="Search name, ID, or wallet"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search organizations"
            className="pl-9"
          />
        </div>
      </div>

      {all.length === 0 ? (
        <Notice tone="neutral" title="No organizations registered">
          Register the first organization to begin the workflow. Organizations are created pending
          and must be approved before they can transact.
        </Notice>
      ) : null}

      <DataTable<Organization>
        columns={[
          {
            key: "name",
            header: "Name",
            render: (organization) => (
              <div>
                <Link
                  href={`/regulator/organizations/${encodeURIComponent(organization.id)}`}
                  className="font-medium text-mr-text underline-offset-4 hover:underline"
                >
                  {organization.name}
                </Link>
                <p className="font-mono text-[12px] text-mr-text-muted">{organization.id}</p>
              </div>
            ),
          },
          { key: "type", header: "Type", render: (organization) => organization.type },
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
              <span className="whitespace-nowrap">{formatTimestamp(organization.registeredAt)}</span>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            render: (organization) => {
              const transition =
                organization.status === "Pending"
                  ? {
                      label: "Approve",
                      variant: "primary" as const,
                      build: buildApproveOrganizationMessage,
                      description: `This makes ${organization.name} active. The wallet ${organization.wallet} is already bound and cannot be changed.`,
                    }
                  : organization.status === "Active"
                    ? {
                        label: "Suspend",
                        variant: "danger" as const,
                        build: buildSuspendOrganizationMessage,
                        description: `This suspends ${organization.name}. It cannot send, accept, or act on transfers while suspended.`,
                      }
                    : {
                        label: "Reactivate",
                        variant: "primary" as const,
                        build: buildReactivateOrganizationMessage,
                        description: `This returns ${organization.name} to active status.`,
                      };

              return (
                <div className="flex flex-wrap items-center gap-3">
                  <ActionButton
                    label={transition.label}
                    variant={transition.variant}
                    build={(caller) =>
                      transition.build({ caller, realmPath: config.realmPath }, organization.id)
                    }
                    readBack={(realmReader) => realmReader.getOrganization(organization.id)}
                    onConfirmed={resource.reload}
                    confirm={{
                      title: `${transition.label} ${organization.name}?`,
                      description: transition.description,
                      confirmText: `${transition.label} organization`,
                      variant: transition.variant === "danger" ? "danger" : "primary",
                    }}
                  />
                  <Link
                    href={`/regulator/organizations/${encodeURIComponent(organization.id)}`}
                    className="text-[12.5px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
                  >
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

      <p className="border-t border-mr-border pt-4 text-[12px] leading-relaxed text-mr-text-subtle">
        There is no organization edit, rename, type change, wallet rotation, or deletion in the
        realm. Status is the only thing a regulator can change.
      </p>

      <DataAsOf at={new Date().toISOString()} onRefresh={resource.reload} />
    </div>
  );
}
