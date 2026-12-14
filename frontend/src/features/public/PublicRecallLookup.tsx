"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertTriangle, Loader2, Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Tabs } from "@/components/ui/Tabs";
import { DataTable } from "@/components/ui/Table";
import { Notice } from "@/features/shared/PageState";
import { ReadFailure, NotFoundPanel } from "@/features/shared/ReadFailure";
import { TraversalNotice } from "@/features/shared/TraversalNotice";
import { RecallStatusBadge, SeverityStatusBadge } from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { RecallFactsCard } from "@/features/recalls/RecallFactsCard";
import { loadKnownRecalls, type KnownRecalls } from "@/lib/gno/derived";
import type { ReadResult } from "@/lib/gno/adapter";
import type { Batch, Recall } from "@/lib/types/medrelay";
import { formatTimestamp } from "@/lib/utils/format";

type RecallLookup =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "done"; result: ReadResult<Recall>; batch: ReadResult<Batch> | null };

type BatchLookup =
  | { kind: "idle" }
  | { kind: "loading" }
  | {
      kind: "done";
      batchId: string;
      recalls: ReadResult<Recall[]>;
      active: ReadResult<Recall>;
    };

type KnownState =
  | { kind: "idle" }
  | { kind: "loading" }
  | { kind: "error"; message: string }
  | { kind: "done"; value: KnownRecalls };

export function PublicRecallLookup() {
  const { reader } = useRealm();
  const [mode, setMode] = useState<"recall" | "batch">("recall");
  const [recallQuery, setRecallQuery] = useState("");
  const [batchQuery, setBatchQuery] = useState("");
  const [recallLookup, setRecallLookup] = useState<RecallLookup>({ kind: "idle" });
  const [batchLookup, setBatchLookup] = useState<BatchLookup>({ kind: "idle" });
  const [known, setKnown] = useState<KnownState>({ kind: "idle" });

  async function runRecall(event: FormEvent) {
    event.preventDefault();
    const id = recallQuery.trim();
    if (!id) return;
    setRecallLookup({ kind: "loading" });
    const result = await reader.getRecall(id);
    const batch = result.status === "ok" ? await reader.getBatch(result.value.batchId) : null;
    setRecallLookup({ kind: "done", result, batch });
  }

  async function runBatch(event: FormEvent) {
    event.preventDefault();
    const id = batchQuery.trim();
    if (!id) return;
    setBatchLookup({ kind: "loading" });
    const [recalls, active] = await Promise.all([
      reader.listRecallsByBatch(id),
      reader.activeRecallForBatch(id),
    ]);
    setBatchLookup({ kind: "done", batchId: id, recalls, active });
  }

  async function buildKnownList() {
    setKnown({ kind: "loading" });
    const organizations = await reader.listOrganizations();
    if (organizations.status !== "ok") {
      setKnown({
        kind: "error",
        message:
          organizations.status === "not_found"
            ? "The organization registry read returned no list."
            : organizations.status === "rpc_error" ||
                organizations.status === "malformed" ||
                organizations.status === "invalid_input"
              ? organizations.message
              : "The organization registry could not be read.",
      });
      return;
    }
    setKnown({ kind: "done", value: await loadKnownRecalls(reader, organizations.value) });
  }

  const loading = mode === "recall" ? recallLookup.kind === "loading" : batchLookup.kind === "loading";

  return (
    <div className="space-y-10">
      <div className="grid gap-8 lg:grid-cols-[1.1fr_0.9fr]">
        <div>
          <Tabs
            tabs={[
              { id: "recall", label: "By recall ID" },
              { id: "batch", label: "By batch ID" },
            ]}
            activeTab={mode}
            onChange={(id) => setMode(id as "recall" | "batch")}
            variant="pills"
          />

          {mode === "recall" ? (
            <form onSubmit={runRecall} className="mt-5 flex max-w-xl flex-col gap-3 sm:flex-row sm:items-end">
              <Input
                label="Recall ID"
                value={recallQuery}
                onChange={(event) => setRecallQuery(event.target.value)}
                placeholder="demo-recall-001"
                aria-label="Recall ID"
                autoComplete="off"
                spellCheck={false}
                className="h-11 font-mono"
              />
              <Button type="submit" size="lg" className="h-11" disabled={loading || recallQuery.trim().length === 0}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="h-4 w-4" aria-hidden="true" />
                )}
                Search
              </Button>
            </form>
          ) : (
            <form onSubmit={runBatch} className="mt-5 flex max-w-xl flex-col gap-3 sm:flex-row sm:items-end">
              <Input
                label="Batch ID"
                value={batchQuery}
                onChange={(event) => setBatchQuery(event.target.value)}
                placeholder="demo-batch-001"
                aria-label="Batch ID"
                autoComplete="off"
                spellCheck={false}
                className="h-11 font-mono"
              />
              <Button type="submit" size="lg" className="h-11" disabled={loading || batchQuery.trim().length === 0}>
                {loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
                ) : (
                  <Search className="h-4 w-4" aria-hidden="true" />
                )}
                Search
              </Button>
            </form>
          )}

          <p className="mt-3 max-w-lg text-[12.5px] leading-relaxed text-mr-text-muted">
            A recall lookup needs a recall or batch ID because the realm exposes no global recall
            directory. A batch lookup returns both the active recall and the full history.
          </p>
        </div>

        <aside className="rounded-xl bg-mr-surface px-5 py-5 ring-1 ring-mr-border">
          <p className="text-caption text-mr-text-subtle">How to read a result</p>
          <ul className="mt-3 space-y-2.5 text-[12.5px] leading-relaxed text-mr-text-muted">
            <li className="flex gap-2.5">
              <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-mr-danger" aria-hidden="true" />
              An active recall means new transfers and acceptances are blocked for the batch.
            </li>
            <li className="flex gap-2.5">
              <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-mr-border-strong" aria-hidden="true" />
              A cleared recall stays on the ledger permanently and remains part of the history.
            </li>
            <li className="flex gap-2.5">
              <span className="mt-1.5 h-1 w-1 flex-none rounded-full bg-mr-brand" aria-hidden="true" />
              Reported dispositions are self-reported by organizations, not verified by the realm.
            </li>
          </ul>
        </aside>
      </div>

      {mode === "recall" && recallLookup.kind !== "idle" ? <RecallResult state={recallLookup} /> : null}

      {mode === "batch" && batchLookup.kind !== "idle" ? <BatchResult state={batchLookup} /> : null}

      <section className="border-t border-mr-border pt-8">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between">
          <div>
            <h2 className="flex items-center gap-2 text-[17px] font-semibold tracking-[-0.015em] text-mr-text">
              <AlertTriangle className="h-4 w-4 text-mr-text-subtle" aria-hidden="true" />
              Known recalls <span className="font-normal text-mr-text-subtle">(derived, partial)</span>
            </h2>
            <p className="mt-1.5 max-w-2xl text-[13px] leading-relaxed text-mr-text-muted">
              There is no global recall index. This list is assembled by walking manufacturers,
              products and batches, and is incomplete if any read fails or a cap is reached.
            </p>
          </div>
          <Button
            variant="secondary"
            size="sm"
            onClick={() => void buildKnownList()}
            loading={known.kind === "loading"}
          >
            Build list
          </Button>
        </div>

        <div className="mt-5 space-y-4">
          {known.kind === "error" ? (
            <Notice tone="danger" title="Known-recall list unavailable">
              {known.message}
            </Notice>
          ) : null}
          {known.kind === "done" ? (
            <>
              <TraversalNotice report={known.value.report} />
              <DataTable<Recall>
                columns={[
                  {
                    key: "id",
                    header: "Recall",
                    render: (recall) => <span className="font-mono text-[12px]">{recall.recallId}</span>,
                  },
                  {
                    key: "batch",
                    header: "Batch",
                    render: (recall) => (
                      <Link
                        href={`/verify/${encodeURIComponent(recall.batchId)}`}
                        className="font-mono text-[12px] text-mr-text underline-offset-4 hover:underline"
                      >
                        {recall.batchId}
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
                ]}
                data={known.value.recalls.map((entry) => entry.recall)}
                keyExtractor={(recall) => recall.recallId}
                emptyTitle="No recalls were found in the scanned batches."
                emptyDescription="This is a bounded walk, not a global index. Look up a specific recall or batch ID above."
              />
            </>
          ) : null}
        </div>
      </section>
    </div>
  );
}

function Searching({ label }: { label: string }) {
  return (
    <div className="flex items-center gap-2.5 rounded-lg border border-mr-border bg-mr-surface px-4 py-3.5 text-[13px] text-mr-text-muted">
      <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
      {label}
    </div>
  );
}

function RecallResult({ state }: { state: RecallLookup }) {
  if (state.kind !== "done") {
    return <Searching label="Searching the ledger…" />;
  }

  const { result, batch } = state;
  if (result.status === "not_found") {
    return (
      <NotFoundPanel
        title="No recall with that ID exists on this chain."
        description="The realm answered and reports no such recall. Check the ID and the configured chain."
      />
    );
  }
  if (result.status !== "ok") return <ReadFailure result={result} />;

  return (
    <RecallFactsCard
      recall={result.value}
      batch={batch && batch.status === "ok" ? batch.value : null}
    >
      <div className="flex flex-wrap items-center gap-3">
        <Link
          href={`/verify/${encodeURIComponent(result.value.batchId)}`}
          className="inline-flex h-8 items-center gap-1.5 rounded-md border border-mr-border bg-mr-surface px-3 text-[12.5px] font-medium text-mr-text transition-colors hover:border-mr-border-strong hover:bg-mr-surface-subtle"
        >
          <ShieldCheck className="h-4 w-4" aria-hidden="true" /> Verify this batch
        </Link>
      </div>
    </RecallFactsCard>
  );
}

function BatchResult({ state }: { state: BatchLookup }) {
  if (state.kind !== "done") {
    return <Searching label="Searching the ledger…" />;
  }

  const { batchId, recalls, active } = state;

  if (recalls.status === "not_found") {
    return (
      <Notice tone="neutral" title={`No recalls are registered for batch ${batchId}.`}>
        The realm answered, and reports no recall history for this batch ID.
      </Notice>
    );
  }
  if (recalls.status !== "ok") return <ReadFailure result={recalls} />;

  return (
    <div className="space-y-5">
      {active.status === "ok" ? (
        <RecallFactsCard recall={active.value} />
      ) : active.status === "not_found" ? (
        <Notice tone="neutral" title={`Batch ${batchId} has no active recall.`}>
          Cleared recalls, if any, are listed below.
        </Notice>
      ) : (
        <ReadFailure result={active} />
      )}

      <section aria-labelledby="batch-recall-history">
        <div className="mb-3 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="batch-recall-history" className="text-[17px] font-semibold tracking-[-0.015em] text-mr-text">
            Recall history for <span className="font-mono text-[13px]">{batchId}</span>
          </h2>
          <span className="font-mono text-[12px] text-mr-text-subtle">
            {recalls.value.length} record{recalls.value.length === 1 ? "" : "s"}
          </span>
        </div>
        <DataTable<Recall>
          columns={[
            {
              key: "id",
              header: "Recall",
              render: (recall) => <span className="font-mono text-[12px]">{recall.recallId}</span>,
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
            {
              key: "reason",
              header: "Reason",
              render: (recall) => <span className="text-[13px]">{recall.reason}</span>,
            },
          ]}
          data={recalls.value}
          keyExtractor={(recall) => recall.recallId}
          emptyTitle="No recall has ever been issued for this batch."
        />
      </section>
    </div>
  );
}
