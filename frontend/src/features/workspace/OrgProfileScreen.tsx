"use client";

import { Building2 } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyId } from "@/components/ui/CopyId";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure } from "@/features/shared/ReadFailure";
import { OrganizationStatusBadge } from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { useActiveOrg } from "./useActiveOrg";
import { formatTimestamp } from "@/lib/utils/format";
import type { Organization } from "@/lib/types/medrelay";

const capabilities: Record<Organization["type"], string[]> = {
  Manufacturer: [
    "Register products and batches; a new batch seeds your inventory.",
    "Initiate transfers to active organizations.",
    "Acknowledge recalls and submit disposition for affected batches.",
  ],
  Distributor: [
    "Accept or reject incoming transfers; acceptance moves units into your inventory.",
    "Initiate transfers of units you hold to active organizations.",
    "Acknowledge recalls and submit disposition for affected batches.",
  ],
  Pharmacy: [
    "Accept or reject incoming transfers.",
    "Acknowledge recalls and submit disposition for affected batches.",
  ],
  Hospital: [
    "Accept or reject incoming transfers.",
    "Acknowledge recalls and submit disposition for affected batches.",
  ],
};

export function OrgProfileScreen() {
  const org = useActiveOrg();
  const { reader } = useRealm();
  const resource = useResource(
    () => (org ? reader.getOrganization(org.id) : Promise.reject(new Error("No organization identity."))),
    org?.id ?? "",
  );

  if (!org) return <Notice tone="warning" title="No organization identity">The workspace could not resolve your organization.</Notice>;
  if (resource.state.kind === "loading") return <LoadingPanel label="Reading your organization record…" />;
  if (resource.state.kind === "error") {
    return <ReadFailure result={{ status: "rpc_error", message: resource.state.message }} onRetry={resource.reload} />;
  }

  const result = resource.state.data;
  if (result.status === "not_found") {
    return <Notice tone="warning" title="Organization not found">The realm reports no organization with ID {org.id}.</Notice>;
  }
  if (result.status !== "ok") return <ReadFailure result={result} onRetry={resource.reload} />;

  const record = result.value;

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center gap-3">
        <Building2 aria-hidden className="size-6 text-mr-brand-strong" />
        <div>
          <h1 className="text-h1 text-mr-text">{record.name}</h1>
          <div className="mt-1 flex flex-wrap items-center gap-2">
            <span className="text-sm text-mr-text-muted">{record.type}</span>
            <OrganizationStatusBadge status={record.status} />
          </div>
        </div>
      </div>

      {record.status !== "Active" ? (
        <Notice tone="warning" title={`Organization is ${record.status}`}>
          Write actions are withheld while this organization is not active. Recall reporting rules are
          enforced by the realm, but this workspace shell closes for pending or suspended organizations.
        </Notice>
      ) : null}

      <Card>
        <CardHeader>
          <CardTitle>On-chain identity</CardTitle>
        </CardHeader>
        <CardContent>
          <DefinitionList
            items={[
              { label: "Organization ID", value: record.id, mono: true },
              { label: "Name", value: record.name },
              { label: "Type", value: record.type },
              { label: "Wallet", value: record.wallet, mono: true },
              { label: "Status", value: <OrganizationStatusBadge status={record.status} /> },
              { label: "Registered at", value: formatTimestamp(record.registeredAt) },
              { label: "Registered by", value: record.registeredBy, mono: true },
            ]}
          />
          <div className="mt-4 flex flex-wrap gap-3 border-t border-mr-border pt-4">
            <CopyId value={record.id} label="Organization ID" />
            <CopyId value={record.wallet} label="Wallet" />
          </div>
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>What this organization can do</CardTitle>
        </CardHeader>
        <CardContent>
          <ul className="list-disc space-y-2 pl-5 text-sm text-mr-text-muted">
            {capabilities[record.type].map((item) => (
              <li key={item}>{item}</li>
            ))}
          </ul>
          <p className="mt-4 text-xs text-mr-text-subtle">
            There is no organization edit, rename, wallet rotation, or deletion in the realm. Contact
            the regulator outside the platform if a record is wrong.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
