"use client";

import { Building2 } from "lucide-react";
import { CopyId } from "@/components/ui/CopyId";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { PageHeader } from "@/components/layout/PageHeader";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure } from "@/features/shared/ReadFailure";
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
    () =>
      org ? reader.getOrganization(org.id) : Promise.reject(new Error("No organization identity.")),
    org?.id ?? "",
  );

  if (!org)
    return (
      <Notice tone="warning" title="No organization identity">
        The workspace could not resolve your organization.
      </Notice>
    );
  if (resource.state.kind === "loading")
    return <LoadingPanel label="Reading your organization record…" />;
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
      <Notice tone="warning" title="Organization not found">
        The realm reports no organization with ID {org.id}.
      </Notice>
    );
  }
  if (result.status !== "ok") return <ReadFailure result={result} onRetry={resource.reload} />;

  const record = result.value;

  return (
    <div className="space-y-9">
      <PageHeader
        title={record.name}
        description="The on-chain identity bound to your wallet. It cannot be edited from the application."
        badges={[
          { label: record.type, tone: "neutral" },
          {
            label: record.status,
            tone:
              record.status === "Active"
                ? "success"
                : record.status === "Pending"
                  ? "warning"
                  : "danger",
          },
        ]}
        metadata={[
          { label: "Org ID", value: record.id },
          { label: "Wallet", value: record.wallet },
        ]}
      />

      {record.status !== "Active" ? (
        <Notice tone="warning" title={`Organization is ${record.status}`}>
          Write actions are withheld while this organization is not active. Recall reporting rules
          are enforced by the realm, but this workspace shell closes for pending or suspended
          organizations.
        </Notice>
      ) : null}

      <div className="grid gap-10 lg:grid-cols-[1.1fr_0.9fr]">
        <section aria-labelledby="identity">
          <h2 id="identity" className="flex items-center gap-2 text-caption text-mr-text-subtle">
            <Building2 className="h-3.5 w-3.5" aria-hidden="true" /> On-chain identity
          </h2>
          <div className="mt-3">
            <DefinitionList
              items={[
                { label: "Organization ID", value: record.id, mono: true },
                { label: "Name", value: record.name },
                { label: "Type", value: record.type },
                { label: "Wallet", value: record.wallet, mono: true },
                { label: "Status", value: record.status },
                { label: "Registered at", value: formatTimestamp(record.registeredAt) },
                { label: "Registered by", value: record.registeredBy, mono: true },
              ]}
            />
          </div>
          <div className="mt-5 flex flex-wrap gap-x-6 gap-y-3 border-t border-mr-border pt-4">
            <CopyId value={record.id} label="Organization ID" />
            <CopyId value={record.wallet} label="Wallet" />
          </div>
        </section>

        <section aria-labelledby="capabilities" className="lg:border-l lg:border-mr-border lg:pl-10">
          <h2 id="capabilities" className="text-caption text-mr-text-subtle">
            What this organization can do
          </h2>
          <ul className="mt-3 divide-y divide-mr-border border-y border-mr-border">
            {capabilities[record.type].map((item) => (
              <li
                key={item}
                className="flex gap-3 py-3 text-[13px] leading-relaxed text-mr-text-muted"
              >
                <span
                  className="mt-1.5 h-1 w-1 flex-none rounded-full bg-mr-brand"
                  aria-hidden="true"
                />
                {item}
              </li>
            ))}
          </ul>
          <p className="mt-4 text-[12px] leading-relaxed text-mr-text-subtle">
            There is no organization edit, rename, wallet rotation, or deletion in the realm. Contact
            the regulator outside the platform if a record is wrong.
          </p>
        </section>
      </div>
    </div>
  );
}
