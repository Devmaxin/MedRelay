"use client";

import { useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { Loader2, Plus, Search } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/Table";
import { Tabs } from "@/components/ui/Tabs";
import { PageHeader, SectionHeader } from "@/components/layout/PageHeader";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure, NotFoundPanel } from "@/features/shared/ReadFailure";
import { TraversalNotice } from "@/features/shared/TraversalNotice";
import { RecallStatusBadge, SeverityStatusBadge } from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { RecallFactsCard } from "@/features/recalls/RecallFactsCard";
import {
  loadKnownRecalls,
  mapLimit,
  TRAVERSAL_CAPS,
  type KnownRecalls,
  type RecallWithBatch,
} from "@/lib/gno/derived";
import type { MedRelayReader, ReadResult } from "@/lib/gno/adapter";
import type { Batch, Organization, Recall } from "@/lib/types/medrelay";
import { formatTimestamp } from "@/lib/utils/format";

interface OversightCount {
  acks: number;
  responses: number;
}

interface RecallListData {
  organizations: ReadResult<Organization[]>;
  known: KnownRecalls | null;
  oversight: Record<string, OversightCount | null>;
}

async function loadRecalls(reader: MedRelayReader): Promise<RecallListData> {
  const organizations = await reader.listOrganizations();
  if (organizations.status !== "ok") return { organizations, known: null, oversight: {} };

  const known = await loadKnownRecalls(reader, organizations.value);
  const reads = await mapLimit(known.recalls, TRAVERSAL_CAPS.concurrency, async (entry) => {
    const result = await reader.getRecallOversight(entry.recall.recallId);
    if (result.status !== "ok") return [entry.recall.recallId, null] as const;
    return [
      entry.recall.recallId,
      { acks: result.value.acknowledgements.length, responses: result.value.responses.length },
    ] as const;
  });
  return { organizations, known, oversight: Object.fromEntries(reads) };
}

type RecallLookup =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "recall"; result: ReadResult<Recall>; batch: ReadResult<Batch> | null }
  | { kind: "batch"; batchId: string; recalls: ReadResult<Recall[]>; active: ReadResult<Recall> };

type Scope = "active" | "cleared" | "all";

function timestamp(iso: string | null): number {
  if (!iso) return 0;
  const value = new Date(iso).getTime();
  return Number.isNaN(value) ? 0 : value;
}

export function RegulatorRecallsScreen() {
  const { reader } = useRealm();
  const resource = useResource(() => loadRecalls(reader), "regulator-recalls");
  const [mode, setMode] = useState<"recall" | "batch">("recall");
  const [recallQuery, setRecallQuery] = useState("");
  const [batchQuery, setBatchQuery] = useState("");
  const [lookup, setLookup] = useState<RecallLookup>({ kind: "idle" });
  const [scope, setScope] = useState<Scope>("active");
  const [search, setSearch] = useState("");

  const data = resource.state.kind === "ok" ? resource.state.data : null;

  const rows = useMemo(() => {
    if (!data || !data.known) return [];
    const query = search.trim().toLowerCase();
    return data.known.recalls
      .filter((entry) => {
        if (scope === "active" && entry.recall.status !== "Active") return false;
        if (scope === "cleared" && entry.recall.status !== "Cleared") return false;
        if (
          query &&
          !entry.recall.recallId.toLowerCase().includes(query) &&
          !entry.recall.batchId.toLowerCase().includes(query)
        ) {
          return false;
        }
        return true;
      })
      .sort((a, b) => timestamp(b.recall.issuedAt) - timestamp(a.recall.issuedAt));
  }, [data, scope, search]);

  async function runRecall(event: FormEvent) {
    event.preventDefault();
    const id = recallQuery.trim();
    if (!id) return;
    setLookup({ kind: "loading" });
    const result = await reader.getRecall(id);
    const batch = result.status === "ok" ? await reader.getBatch(result.value.batchId) : null;
    setLookup({ kind: "recall", result, batch });
  }

  async function runBatch(event: FormEvent) {
    event.preventDefault();
    const id = batchQuery.trim();
    if (!id) return;
    setLookup({ kind: "loading" });
    const [recalls, active] = await Promise.all([
      reader.listRecallsByBatch(id),
      reader.activeRecallForBatch(id),
    ]);
    setLookup({ kind: "batch", batchId: id, recalls, active });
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
  if (!data) return null;

  const known = data.known;
  const activeCount = known
    ? known.recalls.filter((entry) => entry.recall.status === "Active").length
    : 0;
  const busy = lookup.kind === "loading";

  return (
    <div className="space-y-9">
      <PageHeader
        title="Recalls"
        description="Look up a recall or batch directly, or review the derived list of known recalls. There is no global recall index."
        actions={
          <Link
            href="/regulator/recalls/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-mr-text px-4 text-[13px] font-medium text-mr-text-inverse transition-opacity hover:opacity-90"
          >
            <Plus className="h-3.5 w-3.5" aria-hidden="true" /> Issue recall
          </Link>
        }
      />

      {data.organizations.status !== "ok" ? (
        <Notice tone="warning" title="Organization registry unavailable">
          The derived known-recall list depends on the organization registry and could not be built.
          Direct recall and batch lookup below still work.
        </Notice>
      ) : null}

      <section aria-labelledby="lookup">
        <SectionHeader title="Direct lookup" description="Read one recall or every recall for a batch." />
        <div className="mt-4">
          <Tabs
            tabs={[
              { id: "recall", label: "By recall ID" },
              { id: "batch", label: "By batch ID" },
            ]}
            activeTab={mode}
            onChange={(id) => setMode(id as "recall" | "batch")}
            variant="pills"
          />
        </div>
        {mode === "recall" ? (
          <form onSubmit={runRecall} className="mt-4 flex max-w-xl flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                label="Recall ID"
                value={recallQuery}
                onChange={(event) => setRecallQuery(event.target.value)}
                placeholder="recall-001"
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <Button type="submit" disabled={busy || recallQuery.trim().length === 0}>
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4" aria-hidden="true" />
              )}
              Search
            </Button>
          </form>
        ) : (
          <form onSubmit={runBatch} className="mt-4 flex max-w-xl flex-col gap-3 sm:flex-row sm:items-end">
            <div className="flex-1">
              <Input
                label="Batch ID"
                value={batchQuery}
                onChange={(event) => setBatchQuery(event.target.value)}
                placeholder="batch-amx-001"
                autoComplete="off"
                spellCheck={false}
              />
            </div>
            <Button type="submit" disabled={busy || batchQuery.trim().length === 0}>
              {busy ? (
                <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
              ) : (
                <Search className="h-4 w-4" aria-hidden="true" />
              )}
              Search
            </Button>
          </form>
        )}

        {lookup.kind === "recall" ? (
          <div className="mt-5">
            <RecallLookupResult state={lookup} />
          </div>
        ) : null}
        {lookup.kind === "batch" ? (
          <div className="mt-5">
            <BatchLookupResult state={lookup} />
          </div>
        ) : null}
      </section>

      <section aria-labelledby="known" className="border-t border-mr-border pt-8">
        <SectionHeader
          title="Known recalls"
          description={`Derived and partial · ${activeCount} active in the scanned set. This walks manufacturers, products, batches, and their recalls.`}
        />
        {known ? <TraversalNotice report={known.report} /> : null}

        <div className="mt-4 flex flex-col gap-4 lg:flex-row lg:items-center lg:justify-between">
          <Tabs
            tabs={[
              { id: "active", label: `Active (${activeCount})` },
              { id: "cleared", label: "Cleared" },
              { id: "all", label: "All" },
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
              placeholder="Filter by recall or batch ID"
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              aria-label="Filter known recalls"
              className="pl-9"
            />
          </div>
        </div>

        <div className="mt-4">
          {known ? (
            <DataTable<RecallWithBatch>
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
                    <span className="whitespace-nowrap">{formatTimestamp(entry.recall.issuedAt)}</span>
                  ),
                },
                {
                  key: "cleared",
                  header: "Cleared",
                  render: (entry) => (
                    <span className="whitespace-nowrap">
                      {entry.recall.clearedAt ? formatTimestamp(entry.recall.clearedAt) : "—"}
                    </span>
                  ),
                },
                {
                  key: "acks",
                  header: "Acks",
                  align: "right",
                  render: (entry) => {
                    const count = data.oversight[entry.recall.recallId];
                    return count ? (
                      count.acks.toLocaleString("en-US")
                    ) : (
                      <span className="text-mr-text-muted">Unavailable</span>
                    );
                  },
                },
                {
                  key: "responses",
                  header: "Responses",
                  align: "right",
                  render: (entry) => {
                    const count = data.oversight[entry.recall.recallId];
                    return count ? (
                      count.responses.toLocaleString("en-US")
                    ) : (
                      <span className="text-mr-text-muted">Unavailable</span>
                    );
                  },
                },
                {
                  key: "actions",
                  header: "Actions",
                  render: (entry) => (
                    <Link
                      href={`/regulator/recalls/${encodeURIComponent(entry.recall.recallId)}`}
                      className="text-[12.5px] font-medium text-mr-text transition-colors hover:text-mr-brand-text"
                    >
                      View
                    </Link>
                  ),
                },
              ]}
              data={rows}
              keyExtractor={(entry) => entry.recall.recallId}
              emptyTitle={
                known.recalls.length === 0
                  ? "No recalls found in the scanned batches."
                  : "No recalls match this view."
              }
              emptyDescription="Look up a recall or batch ID above. This list is a bounded walk, not a global index."
            />
          ) : (
            <p className="text-[13px] text-mr-text-muted">
              The derived list could not be built because the organization registry is unavailable.
            </p>
          )}
        </div>

        <p className="mt-4 border-t border-mr-border pt-4 text-[12px] leading-relaxed text-mr-text-subtle">
          Acknowledgement and response counts are read per recall from the public oversight record. A
          count shown as “Unavailable” was not read successfully; zero is a real count only when the
          read succeeded.
        </p>
      </section>
    </div>
  );
}

function RecallLookupResult({ state }: { state: Extract<RecallLookup, { kind: "recall" }> }) {
  if (state.result.status === "not_found") {
    return (
      <NotFoundPanel
        title="No recall with that ID exists on this chain."
        description="The realm answered and reports no such recall. Check the ID and the configured chain."
      />
    );
  }
  if (state.result.status !== "ok") return <ReadFailure result={state.result} />;

  return (
    <RecallFactsCard
      recall={state.result.value}
      batch={state.batch && state.batch.status === "ok" ? state.batch.value : null}
    >
      <div className="flex flex-wrap gap-3">
        <Link
          href={`/regulator/recalls/${encodeURIComponent(state.result.value.recallId)}`}
          className="inline-flex h-8 items-center rounded-md border border-mr-border px-3 text-[12.5px] font-medium text-mr-text transition-colors hover:border-mr-border-strong hover:bg-mr-surface-subtle"
        >
          Open oversight
        </Link>
      </div>
    </RecallFactsCard>
  );
}

function BatchLookupResult({ state }: { state: Extract<RecallLookup, { kind: "batch" }> }) {
  const { recalls, active, batchId } = state;

  return (
    <div className="space-y-4">
      {active.status === "ok" ? (
        <RecallFactsCard recall={active.value} />
      ) : active.status === "not_found" ? (
        <Notice tone="neutral" title={`Batch ${batchId} has no active recall.`}>
          Cleared recalls, if any, are listed below.
        </Notice>
      ) : (
        <ReadFailure result={active} />
      )}

      {recalls.status === "not_found" ? (
        <Notice tone="neutral" title={`No recalls are registered for batch ${batchId}.`}>
          The realm answered, and reports no recall history for this batch.
        </Notice>
      ) : recalls.status !== "ok" ? (
        <ReadFailure result={recalls} />
      ) : (
        <DataTable<Recall>
          columns={[
            {
              key: "recall",
              header: "Recall",
              render: (recall) => (
                <Link
                  href={`/regulator/recalls/${encodeURIComponent(recall.recallId)}`}
                  className="font-mono text-[12px] text-mr-text underline-offset-4 hover:underline"
                >
                  {recall.recallId}
                </Link>
              ),
            },
            {
              key: "severity",
              header: "Severity",
              render: (recall) => <SeverityStatusBadge severity={recall.severity} />,
            },
            {
              key: "status",
              header: "Status",
              render: (recall) => <RecallStatusBadge status={recall.status} />,
            },
            {
              key: "issued",
              header: "Issued",
              render: (recall) => (
                <span className="whitespace-nowrap">{formatTimestamp(recall.issuedAt)}</span>
              ),
            },
            {
              key: "cleared",
              header: "Cleared",
              render: (recall) => (
                <span className="whitespace-nowrap">
                  {recall.clearedAt ? formatTimestamp(recall.clearedAt) : "—"}
                </span>
              ),
            },
          ]}
          data={recalls.value}
          keyExtractor={(recall) => recall.recallId}
          emptyTitle={`No recalls are registered for batch ${batchId}.`}
        />
      )}
    </div>
  );
}
