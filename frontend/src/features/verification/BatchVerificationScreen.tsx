"use client";

import { useCallback, useEffect, useMemo, useState, type FormEvent } from "react";
import { useSearchParams } from "next/navigation";
import { AlertCircle, Loader2, Search, SearchX, ServerCrash } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { createMedRelayReader, type ReadResult } from "@/lib/gno/adapter";
import { getGnoConfig } from "@/lib/config/env";
import type { BatchVerification } from "@/lib/types/medrelay";
import { BatchVerificationReport } from "./BatchVerificationReport";

type Phase =
  | { kind: "idle" }
  | { kind: "loading"; batchId: string }
  | { kind: "result"; batchId: string; result: ReadResult<BatchVerification> };

export function BatchVerificationScreen() {
  const config = useMemo(() => getGnoConfig(), []);
  const reader = useMemo(
    () => createMedRelayReader({ rpcUrl: config.rpcUrl, realmPath: config.realmPath }),
    [config.rpcUrl, config.realmPath],
  );

  // Deep links: /verify?batch=<id>
  const initialBatchId = useSearchParams().get("batch")?.trim() ?? "";

  const [batchId, setBatchId] = useState(initialBatchId);
  const [phase, setPhase] = useState<Phase>(
    initialBatchId ? { kind: "loading", batchId: initialBatchId } : { kind: "idle" },
  );

  const verify = useCallback(
    async (rawBatchId: string) => {
      const id = rawBatchId.trim();
      if (!id) return;
      setPhase({ kind: "loading", batchId: id });
      const result = await reader.getBatchVerification(id);
      setPhase({ kind: "result", batchId: id, result });
    },
    [reader],
  );

  useEffect(() => {
    if (!initialBatchId) return;
    let cancelled = false;
    void reader.getBatchVerification(initialBatchId).then((result) => {
      if (!cancelled) setPhase({ kind: "result", batchId: initialBatchId, result });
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
          <CardTitle>Verify a batch</CardTitle>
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
          <p className="mt-3 text-xs text-slate-500 dark:text-slate-400">
            Reads <code className="font-mono">{config.realmPath}.GetBatchVerification</code> from{" "}
            <code className="font-mono">{config.chainId}</code> at{" "}
            <code className="font-mono break-all">{config.rpcUrl}</code>. No wallet needed.
          </p>
        </CardContent>
      </Card>

      {phase.kind === "loading" ? (
        <Card>
          <CardContent className="flex items-center gap-3 text-sm text-slate-600 dark:text-slate-300">
            <Loader2 aria-hidden className="size-4 animate-spin" />
            Querying the ledger for {phase.batchId}…
          </CardContent>
        </Card>
      ) : null}

      {phase.kind === "result" ? <ResultView phase={phase} /> : null}
    </div>
  );
}

function ResultView({ phase }: { phase: Extract<Phase, { kind: "result" }> }) {
  const { result, batchId } = phase;

  switch (result.status) {
    case "ok":
      return <BatchVerificationReport record={result.value} />;

    case "not_found":
      return (
        <Card>
          <CardContent className="flex items-start gap-3">
            <SearchX aria-hidden className="mt-0.5 size-5 shrink-0 text-slate-400" />
            <div>
              <p className="text-sm font-medium text-slate-900 dark:text-slate-100">
                No batch with ID “{batchId}” exists on this chain.
              </p>
              <p className="mt-1 text-sm text-slate-600 dark:text-slate-300">
                The realm answered, and reports that no such batch is registered. Check the batch
                ID, and that this app points at the chain the product was registered on.
              </p>
            </div>
          </CardContent>
        </Card>
      );

    case "rpc_error":
      return (
        <Card className="border-red-200 dark:border-red-900/60">
          <CardContent className="flex items-start gap-3">
            <ServerCrash aria-hidden className="mt-0.5 size-5 shrink-0 text-red-500" />
            <div className="min-w-0">
              <p className="text-sm font-medium text-red-700 dark:text-red-300">The node could not answer</p>
              <p className="mt-1 break-words font-mono text-xs text-red-700/80 dark:text-red-300/80">
                {result.message}
              </p>
              {result.log ? (
                <pre className="mt-2 max-h-40 overflow-auto rounded bg-red-50 p-2 text-xs text-red-900 dark:bg-red-950/40 dark:text-red-200">
                  {result.log}
                </pre>
              ) : null}
            </div>
          </CardContent>
        </Card>
      );

    case "malformed":
      return (
        <Card className="border-amber-200 dark:border-amber-900/60">
          <CardContent className="flex items-start gap-3">
            <AlertCircle aria-hidden className="mt-0.5 size-5 shrink-0 text-amber-500" />
            <div>
              <p className="text-sm font-medium text-amber-800 dark:text-amber-300">
                The answer did not match the expected record
              </p>
              <p className="mt-1 break-words font-mono text-xs text-amber-800/80 dark:text-amber-300/80">
                {result.message}
              </p>
            </div>
          </CardContent>
        </Card>
      );
  }
}
