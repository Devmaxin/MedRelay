"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { AlertTriangle, Loader2, Search, ShieldCheck } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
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
            : organizations.status === "rpc_error" || organizations.status === "malformed" || organizations.status === "invalid_input"
              ? organizations.message
              : "The organization registry could not be read.",
      });
      return;
    }
    setKnown({ kind: "done", value: await loadKnownRecalls(reader, organizations.value) });
  }

  return (
    <div className="space-y-6">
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
        <form onSubmit={runRecall} className="flex max-w-xl flex-col gap-3 sm:flex-row sm:items-end">
          <Input
            label="Recall ID"
            value={recallQuery}
            onChange={(event) => setRecallQuery(event.target.value)}
            placeholder="recall-001"
            aria-label="Recall ID"
            autoComplete="off"
            spellCheck={false}
          />
          <Button type="submit" disabled={recallLookup.kind === "loading" || recallQuery.trim().length === 0}>
            {recallLookup.kind === "loading" ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Search aria-hidden className="size-4" />}
            Search
          </Button>
        </form>
      ) : (
        <form onSubmit={runBatch} className="flex max-w-xl flex-col gap-3 sm:flex-row sm:items-end">
          <Input
            label="Batch ID"
            value={batchQuery}
            onChange={(event) => setBatchQuery(event.target.value)}
            placeholder="batch-amx-001"
            aria-label="Batch ID"
            autoComplete="off"
            spellCheck={false}
          />
          <Button type="submit" disabled={batchLookup.kind === "loading" || batchQuery.trim().length === 0}>
            {batchLookup.kind === "loading" ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Search aria-hidden className="size-4" />}
            Search
          </Button>
        </form>
      )}

      <p className="text-sm text-mr-text-muted">
        The realm exposes no global recall directory: lookup requires a recall or batch ID.
        A recall&apos;s public history is also shown on its batch&apos;s verification page.
      </p>

      {mode === "recall" && recallLookup.kind !== "idle" ? (
        <RecallResult state={recallLookup} />
      ) : null}

      {mode === "batch" && batchLookup.kind !== "idle" ? (
        <BatchResult state={batchLookup} />
      ) : null}

      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <AlertTriangle aria-hidden className="size-5 text-mr-text-muted" />
            Known recalls (derived, partial)
          </CardTitle>
          <Button variant="secondary" size="sm" onClick={() => void buildKnownList()} loading={known.kind === "loading"}>
            Build list
          </Button>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-mr-text-muted">
            There is no global recall index. This list is assembled by walking manufacturers,
            products, and batches, and is incomplete if any read fails or a cap is reached.
          </p>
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
                  { key: "id", header: "Recall", render: (recall) => <span className="font-mono text-xs">{recall.recallId}</span> },
                  {
                    key: "batch",
                    header: "Batch",
                    render: (recall) => (
                      <Link href={`/verify/${encodeURIComponent(recall.batchId)}`} className="font-mono text-xs text-mr-brand hover:underline">
                        {recall.batchId}
                      </Link>
                    ),
                  },
                  { key: "severity", header: "Severity", render: (recall) => <SeverityStatusBadge severity={recall.severity} /> },
                  { key: "status", header: "Status", render: (recall) => <RecallStatusBadge status={recall.status} /> },
                  { key: "issued", header: "Issued", render: (recall) => <span className="whitespace-nowrap">{formatTimestamp(recall.issuedAt)}</span> },
                ]}
                data={known.value.recalls.map((entry) => entry.recall)}
                keyExtractor={(recall) => recall.recallId}
                emptyTitle="No recalls were found in the scanned batches."
                emptyDescription="This is a bounded walk, not a global index. Look up a specific recall or batch ID above."
              />
            </>
          ) : null}
        </CardContent>
      </Card>
    </div>
  );
}

function RecallResult({ state }: { state: RecallLookup }) {
  if (state.kind !== "done") {
    return (
      <Card>
        <CardContent className="flex items-center gap-2 text-sm text-mr-text-muted">
          <Loader2 aria-hidden className="size-4 animate-spin" /> Searching the ledger…
        </CardContent>
      </Card>
    );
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
        <Link href={`/verify/${encodeURIComponent(result.value.batchId)}`} className="inline-flex h-8 items-center rounded-md border border-mr-border px-3 text-sm font-medium text-mr-text hover:bg-mr-surface-subtle">
          <ShieldCheck aria-hidden className="mr-1 size-4" /> Verify this batch
        </Link>
      </div>
    </RecallFactsCard>
  );
}

function BatchResult({ state }: { state: BatchLookup }) {
  if (state.kind !== "done") {
    return (
      <Card>
        <CardContent className="flex items-center gap-2 text-sm text-mr-text-muted">
          <Loader2 aria-hidden className="size-4 animate-spin" /> Searching the ledger…
        </CardContent>
      </Card>
    );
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

      <Card>
        <CardHeader>
          <CardTitle>Recall history for batch {batchId}</CardTitle>
        </CardHeader>
        <CardContent>
          <DataTable<Recall>
            columns={[
              { key: "id", header: "Recall", render: (recall) => <span className="font-mono text-xs">{recall.recallId}</span> },
              { key: "severity", header: "Severity", render: (recall) => <SeverityStatusBadge severity={recall.severity} /> },
              { key: "status", header: "Status", render: (recall) => <RecallStatusBadge status={recall.status} /> },
              { key: "issued", header: "Issued", render: (recall) => <span className="whitespace-nowrap">{formatTimestamp(recall.issuedAt)}</span> },
              { key: "cleared", header: "Cleared", render: (recall) => <span className="whitespace-nowrap">{recall.clearedAt ? formatTimestamp(recall.clearedAt) : "—"}</span> },
              { key: "reason", header: "Reason", render: (recall) => <span className="text-sm">{recall.reason}</span> },
            ]}
            data={recalls.value}
            keyExtractor={(recall) => recall.recallId}
            emptyTitle="No recall has ever been issued for this batch."
          />
        </CardContent>
      </Card>
    </div>
  );
}
