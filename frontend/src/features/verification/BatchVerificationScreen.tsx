"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { Loader2, Search, SearchX } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useRealm } from "@/features/shared/useRealm";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure, NotFoundPanel } from "@/features/shared/ReadFailure";
import { loadBatchDetails, type BatchDetails } from "@/lib/gno/derived";
import { BatchVerificationReport } from "./BatchVerificationReport";

type Phase =
  | { kind: "idle" }
  | { kind: "loading"; batchId: string }
  | { kind: "result"; batchId: string; details: BatchDetails };

export function BatchVerificationScreen({
  initialBatchId: initialBatchIdProp,
}: {
  initialBatchId?: string;
} = {}) {
  const { reader, config } = useRealm();
  const searchBatchId = useSearchParams().get("batch")?.trim() ?? "";
  const initialBatchId = initialBatchIdProp?.trim() || searchBatchId;

  const [batchId, setBatchId] = useState(initialBatchId);
  const [phase, setPhase] = useState<Phase>(
    initialBatchId ? { kind: "loading", batchId: initialBatchId } : { kind: "idle" },
  );

  const verify = useCallback(
    async (rawBatchId: string) => {
      const id = rawBatchId.trim();
      if (!id) return;
      setPhase({ kind: "loading", batchId: id });
      const details = await loadBatchDetails(reader, id);
      setPhase({ kind: "result", batchId: id, details });
    },
    [reader],
  );

  useEffect(() => {
    if (!initialBatchId) return;
    let cancelled = false;
    void loadBatchDetails(reader, initialBatchId).then((details) => {
      if (!cancelled) setPhase({ kind: "result", batchId: initialBatchId, details });
    });
    return () => {
      cancelled = true;
    };
  }, [initialBatchId, reader]);

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void verify(batchId);
  }

  return (
    <div className="space-y-6">
      <Card>
        <CardHeader>
          <CardTitle>{initialBatchId ? "Verify another batch" : "Verify a batch"}</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="flex flex-col gap-3 sm:flex-row">
            <Input
              name="batchId"
              value={batchId}
              onChange={(event) => setBatchId(event.target.value)}
              placeholder="Batch ID, e.g. batch-amx-001"
              aria-label="Batch ID"
              autoComplete="off"
              spellCheck={false}
            />
            <Button type="submit" disabled={phase.kind === "loading" || batchId.trim().length === 0}>
              {phase.kind === "loading" ? (
                <Loader2 aria-hidden className="size-4 animate-spin" />
              ) : (
                <Search aria-hidden className="size-4" />
              )}
              Verify
            </Button>
          </form>
          <p className="mt-3 text-xs text-mr-text-muted">
            Reads <code className="font-mono">GetBatchVerification</code> from{" "}
            <code className="font-mono">{config.chainId}</code> at{" "}
            <code className="font-mono break-all">{config.rpcUrl}</code>. No wallet needed.
          </p>
        </CardContent>
      </Card>

      {phase.kind === "loading" ? <LoadingPanel label={`Querying the ledger for ${phase.batchId}…`} /> : null}

      {phase.kind === "result" ? <ResultView phase={phase} onRetry={() => void verify(phase.batchId)} /> : null}
    </div>
  );
}

function ResultView({
  phase,
  onRetry,
}: {
  phase: Extract<Phase, { kind: "result" }>;
  onRetry: () => void;
}) {
  const { details, batchId } = phase;
  const verification = details.verification;

  if (verification.status === "not_found") {
    return (
      <NotFoundPanel
        title={`No batch with ID “${batchId}” exists on this chain.`}
        description="The realm answered and reports no such batch. Check the batch ID, and confirm this app points at the chain the product was registered on."
        actionLabel="Try another ID"
        onAction={onRetry}
      />
    );
  }

  if (verification.status !== "ok") {
    return <ReadFailure result={verification} onRetry={onRetry} />;
  }

  const batch = details.batch && details.batch.status === "ok" ? details.batch.value : null;
  const product = details.product && details.product.status === "ok" ? details.product.value : null;

  return (
    <div className="space-y-4">
      {!batch || details.product?.status !== "ok" ? (
        <Notice tone="warning" title="Some supplementary reads were unavailable">
          The public verification record is complete.{" "}
          {!batch
            ? "The batch registration record could not be read, so “registered at/by” is marked unavailable. "
            : ""}
          {details.product?.status !== "ok"
            ? "The product record could not be read, so product code and description are omitted."
            : ""}
        </Notice>
      ) : null}
      <BatchVerificationReport record={verification.value} batch={batch} product={product} />
      <div className="flex flex-wrap gap-3">
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <SearchX aria-hidden className="size-4" /> Verify another batch
        </Button>
        <a href="/recalls" className="inline-flex h-8 items-center rounded-md border border-mr-border px-3 text-sm font-medium text-mr-text hover:bg-mr-surface-subtle">
          Recall lookup
        </a>
      </div>
    </div>
  );
}
