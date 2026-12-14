"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { ClipboardCheck, Search, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { PageHeader } from "@/components/layout/PageHeader";
import { ActionButton } from "@/features/shared/ActionButton";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure } from "@/features/shared/ReadFailure";
import { DataAsOf, TraversalNotice } from "@/features/shared/TraversalNotice";
import { RecallStatusBadge, SeverityStatusBadge } from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { useActiveOrg } from "./useActiveOrg";
import { buildAcknowledgeRecallMessage } from "@/features/blockchain/writes";
import { loadOrgRecalls, mapLimit, TRAVERSAL_CAPS } from "@/lib/gno/derived";
import type { MedRelayReader } from "@/lib/gno/adapter";
import type { Batch, Recall, RecallOversight } from "@/lib/types/medrelay";
import { formatTimestamp } from "@/lib/utils/format";

interface RecallRow {
  recall: Recall;
  batch: Batch | null;
  oversight: RecallOversight | null;
  acknowledged: boolean;
  responded: boolean;
}

interface RecallListData {
  rows: RecallRow[];
  report: {
    generatedAt: string;
    complete: boolean;
    scanned: number;
    capped: boolean;
    failures: number;
    notes: string[];
  };
  oversightFailures: number;
}

async function loadRecallList(reader: MedRelayReader, orgId: string): Promise<RecallListData> {
  const base = await loadOrgRecalls(reader, orgId);

  let oversightFailures = 0;
  const oversightReads = await mapLimit(base.recalls, TRAVERSAL_CAPS.concurrency, async (entry) => {
    const result = await reader.getRecallOversight(entry.recall.recallId);
    if (result.status !== "ok") {
      oversightFailures += 1;
      return null;
    }
    return result.value;
  });

  const rows: RecallRow[] = base.recalls.map((entry, index) => {
    const oversight = oversightReads[index] ?? null;
    return {
      recall: entry.recall,
      batch: entry.batch,
      oversight,
      acknowledged: oversight?.acknowledgements.some((record) => record.organizationId === orgId) ?? false,
      responded: oversight?.responses.some((record) => record.organizationId === orgId) ?? false,
    };
  });

  const notes = [...base.report.notes];
  if (oversightFailures > 0) {
    notes.push(
      `${oversightFailures} oversight record${oversightFailures === 1 ? "" : "s"} could not be read`,
    );
  }

  return {
    rows,
    oversightFailures,
    report: {
      generatedAt: base.report.generatedAt,
      complete: base.report.complete && oversightFailures === 0,
      scanned: base.report.scanned + base.recalls.length,
      capped: base.report.capped,
      failures: base.report.failures + oversightFailures,
      notes,
    },
  };
}

type Scope = "active" | "cleared" | "all";

function reportingLabel(row: RecallRow): React.ReactNode {
  if (!row.oversight) return <span className="text-mr-text-muted">Unavailable</span>;
  if (row.acknowledged && row.responded) return <Badge tone="success">Acknowledged + responded</Badge>;
  if (row.acknowledged) return <Badge tone="info">Acknowledged</Badge>;
  if (row.responded) return <Badge tone="info">Response submitted</Badge>;
  return <Badge tone="neutral">No record</Badge>;
}

function timestamp(iso: string | null): number {
  if (!iso) return 0;
  const value = new Date(iso).getTime();
  return Number.isNaN(value) ? 0 : value;
}

export function WorkspaceRecallsScreen() {
  const org = useActiveOrg();
  const { reader, config } = useRealm();
  const resource = useResource(
    () =>
      org ? loadRecallList(reader, org.id) : Promise.reject(new Error("No organization identity.")),
    org?.id ?? "",
  );
  const [scope, setScope] = useState<Scope>("active");
  const [search, setSearch] = useState("");

  const data = resource.state.kind === "ok" ? resource.state.data : null;

  const rows = useMemo(() => {
    if (!data) return [];
    const query = search.trim().toLowerCase();
    return data.rows
      .filter((row) => {
        if (scope === "active" && row.recall.status !== "Active") return false;
        if (scope === "cleared" && row.recall.status !== "Cleared") return false;
        if (
          query &&
          !row.recall.recallId.toLowerCase().includes(query) &&
          !row.recall.batchId.toLowerCase().includes(query)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => timestamp(b.recall.issuedAt) - timestamp(a.recall.issuedAt));
  }, [data, scope, search]);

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

  const active = data.rows.filter((row) => row.recall.status === "Active").length;
  const affectedBatches = new Set(data.rows.map((row) => row.recall.batchId)).size;

  return (
    <div className="space-y-7">
      <PageHeader
        title="Recalls affecting your organization"
        description={`${data.rows.length} recall${data.rows.length === 1 ? "" : "s"} across ${affectedBatches} batch${affectedBatches === 1 ? "" : "es"}, ${active} active. Built from the batches you hold and the transfers you accepted.`}
      />

      <TraversalNotice report={data.report} />

      {data.rows.length === 0 ? (
        <Notice tone="neutral" title="No recalls affect your organization">
          This list contains batches your organization holds or has accepted. The realm exposes no
          organization-to-recall index, so the list is assembled from inventory and transfer reads.
        </Notice>
      ) : null}

      <div className="flex flex-col gap-3 border-b border-mr-border pb-4 sm:flex-row sm:items-center sm:justify-between">
        <Tabs
          tabs={[
            { id: "active", label: `Active (${active})` },
            { id: "cleared", label: "Cleared" },
            { id: "all", label: "All" },
          ]}
          activeTab={scope}
          onChange={(id) => setScope(id as Scope)}
          variant="pills"
        />
        <div className="relative sm:w-72">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mr-text-subtle"
            aria-hidden="true"
          />
          <Input
            placeholder="Search recall or batch ID"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search recalls"
            className="pl-9"
          />
        </div>
      </div>

      <DataTable<RecallRow>
        columns={[
          {
            key: "recall",
            header: "Recall",
            render: (row) => (
              <Link
                href={`/app/recalls/${encodeURIComponent(row.recall.recallId)}`}
                className="font-mono text-[12px] text-mr-text underline-offset-4 hover:underline"
              >
                {row.recall.recallId}
              </Link>
            ),
          },
          {
            key: "batch",
            header: "Batch",
            render: (row) => (
              <div>
                <Link
                  href={`/app/batches/${encodeURIComponent(row.recall.batchId)}`}
                  className="font-mono text-[12px] text-mr-text underline-offset-4 hover:underline"
                >
                  {row.recall.batchId}
                </Link>
                {row.batch ? (
                  <p className="text-[12px] text-mr-text-muted">Lot {row.batch.lotNumber}</p>
                ) : null}
              </div>
            ),
          },
          {
            key: "severity",
            header: "Severity",
            render: (row) => <SeverityStatusBadge severity={row.recall.severity} />,
          },
          {
            key: "status",
            header: "Status",
            render: (row) => <RecallStatusBadge status={row.recall.status} />,
          },
          {
            key: "issued",
            header: "Issued",
            render: (row) => (
              <span className="whitespace-nowrap">{formatTimestamp(row.recall.issuedAt)}</span>
            ),
          },
          {
            key: "cleared",
            header: "Cleared",
            render: (row) => (
              <span className="whitespace-nowrap">
                {row.recall.clearedAt ? formatTimestamp(row.recall.clearedAt) : "—"}
              </span>
            ),
          },
          { key: "reporting", header: "Your reporting", render: (row) => reportingLabel(row) },
          {
            key: "actions",
            header: "Actions",
            render: (row) => (
              <div className="space-y-2">
                <Link
                  href={`/app/recalls/${encodeURIComponent(row.recall.recallId)}`}
                  className="text-[12.5px] font-medium text-mr-text transition-colors hover:text-mr-brand-text"
                >
                  View
                </Link>
                {row.recall.status === "Active" && !row.acknowledged ? (
                  <ActionButton
                    label="Acknowledge"
                    build={(caller) =>
                      buildAcknowledgeRecallMessage(
                        { caller, realmPath: config.realmPath },
                        row.recall.recallId,
                      )
                    }
                    readBack={async (realmReader) => {
                      const result = await realmReader.getRecallOversight(row.recall.recallId);
                      if (result.status !== "ok") return result;
                      const present = result.value.acknowledgements.some(
                        (record) => record.organizationId === org.id,
                      );
                      if (!present) {
                        return {
                          status: "malformed",
                          message: "the acknowledgement is not visible in the public oversight record yet",
                        };
                      }
                      return result;
                    }}
                    onConfirmed={resource.reload}
                    confirm={{
                      title: `Acknowledge recall ${row.recall.recallId}?`,
                      description:
                        "This records that your organization has seen the recall. It is stored once and cannot be edited.",
                      confirmText: "Acknowledge recall",
                      variant: "primary",
                    }}
                    variant="primary"
                  />
                ) : null}
              </div>
            ),
          },
        ]}
        data={rows}
        keyExtractor={(row) => row.recall.recallId}
        emptyTitle={
          data.rows.length === 0
            ? "No recalls affect your organization."
            : "No recalls match this view."
        }
        emptyDescription={
          data.rows.length === 0
            ? "Recalls appear when a held or accepted batch is recalled by the regulator."
            : "Switch tabs or clear the search."
        }
      />

      <div className="space-y-2 border-t border-mr-border pt-4 text-[12px] leading-relaxed text-mr-text-subtle">
        <p className="flex items-start gap-2">
          <ShieldAlert className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          Reporting status is read from the public oversight record. After a reload the realm still
          reports the stored acknowledgement and response.
        </p>
        <p className="flex items-start gap-2">
          <ClipboardCheck className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          A recall applies when your organization holds units of the batch or appears on an accepted
          transfer of it.
        </p>
      </div>

      <DataAsOf at={data.report.generatedAt} onRefresh={resource.reload} />
    </div>
  );
}
