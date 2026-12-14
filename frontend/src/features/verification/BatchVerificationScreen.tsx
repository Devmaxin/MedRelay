"use client";

import { useCallback, useEffect, useState, type FormEvent } from "react";
import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { Loader2, Search, SearchX } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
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

  const compact = Boolean(initialBatchId);

  return (
    <div className="space-y-9">
      <form
        onSubmit={onSubmit}
        className="rounded-xl border border-mr-border bg-mr-surface px-5 py-5 sm:px-6"
        aria-label="Batch lookup"
      >
        <label htmlFor="batch-lookup" className="text-caption text-mr-text-subtle">
          Batch ID
        </label>
        <div className="mt-2.5 flex flex-col gap-2.5 sm:flex-row">
          <div className="relative flex-1">
            <Search
              className="pointer-events-none absolute left-3.5 top-1/2 h-4 w-4 -translate-y-1/2 text-mr-text-subtle"
              aria-hidden="true"
            />
            <input
              id="batch-lookup"
              name="batchId"
              value={batchId}
              onChange={(event) => setBatchId(event.target.value)}
              placeholder="demo-batch-001"
              autoComplete="off"
              spellCheck={false}
              className={cn(
                "w-full rounded-lg border border-mr-border bg-mr-canvas/40 pl-10 pr-3 font-mono text-mr-text",
                "placeholder:text-mr-text-subtle focus:border-mr-focus focus:outline-none focus:ring-2 focus:ring-mr-focus/25",
                compact ? "h-10 text-[13px]" : "h-12 text-[14px]"
              )}
            />
          </div>
          <Button
            type="submit"
            size={compact ? "md" : "lg"}
            disabled={phase.kind === "loading" || batchId.trim().length === 0}
            className={compact ? "h-10" : "h-12 px-6"}
          >
            {phase.kind === "loading" ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )}
            Verify
          </Button>
        </div>
        <p className="mt-3 text-[12px] leading-relaxed text-mr-text-subtle">
          Reads <span className="font-mono text-mr-text-muted">GetBatchVerification</span> from{" "}
          <span className="font-mono text-mr-text-muted">{config.chainId}</span> at{" "}
          <span className="font-mono text-mr-text-muted break-all">{config.rpcUrl}</span>. No wallet
          needed.
        </p>
      </form>

      {phase.kind === "loading" ? <LoadingPanel label={`Querying the ledger for ${phase.batchId}…`} /> : null}

      {phase.kind === "result" ? <ResultView phase={phase} onRetry={() => void verify(phase.batchId)} /> : null}

      {phase.kind === "idle" ? (
        <div className="rounded-xl border border-dashed border-mr-border px-6 py-12 text-center">
          <p className="text-[14px] font-medium text-mr-text">Nothing read yet.</p>
          <p className="mx-auto mt-1.5 max-w-md text-[13px] leading-relaxed text-mr-text-muted">
            Enter a batch ID above to read its public record. The lookup performs one realm read and
            needs no account.
          </p>
        </div>
      ) : null}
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
    <div className="space-y-6">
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
      <div className="flex flex-wrap gap-2.5 border-t border-mr-border pt-6">
        <Button variant="secondary" size="sm" onClick={onRetry}>
          <SearchX className="h-4 w-4" aria-hidden="true" /> Verify another batch
        </Button>
        <Link
          href="/recalls"
          className="inline-flex h-8 items-center rounded-md px-3 text-[12.5px] font-medium text-mr-text-muted transition-colors hover:bg-mr-surface-subtle hover:text-mr-text"
        >
          Recall lookup
        </Link>
      </div>
    </div>
  );
}
