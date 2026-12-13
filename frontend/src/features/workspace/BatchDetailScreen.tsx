"use client";

import Link from "next/link";
import { Package, RotateCcw } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure, NotFoundPanel } from "@/features/shared/ReadFailure";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { useActiveOrg } from "./useActiveOrg";
import { BatchVerificationReport } from "@/features/verification/BatchVerificationReport";
import { loadBatchDetails, type BatchDetails } from "@/lib/gno/derived";
import type { MedRelayReader } from "@/lib/gno/adapter";

interface BatchPage {
  details: BatchDetails;
}

async function loadBatch(reader: MedRelayReader, batchId: string): Promise<BatchPage> {
  return { details: await loadBatchDetails(reader, batchId) };
}

export function BatchDetailScreen({ batchId }: { batchId: string }) {
  const org = useActiveOrg();
  const { reader } = useRealm();
  const resource = useResource(() => loadBatch(reader, batchId), batchId);
  const inventory = useResource(
    () => (org ? reader.getInventory(org.id, batchId) : Promise.resolve({ status: "not_found" as const })),
    `${org?.id ?? ""}:${batchId}`,
  );

  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return <ReadFailure result={{ status: "rpc_error", message: resource.state.message }} onRetry={resource.reload} />;
  }

  const { details } = resource.state.data;
  const verification = details.verification;
  if (verification.status === "not_found") {
    return <NotFoundPanel title={`No batch with ID “${batchId}” exists.`} description="Check the batch ID and the configured chain." />;
  }
  if (verification.status !== "ok") return <ReadFailure result={verification} onRetry={resource.reload} />;

  const record = verification.value;
  const batch = details.batch && details.batch.status === "ok" ? details.batch.value : null;
  const product = details.product && details.product.status === "ok" ? details.product.value : null;

  const custody = inventory.state.kind === "ok" ? inventory.state.data : null;
  const available = custody && custody.status === "ok" ? custody.value.available : 0;
  const canTransfer = Boolean(org && org.status === "Active" && available > 0 && !record.recalled);

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-caption text-mr-text-muted">Batch</p>
          <h1 className="mt-1 font-mono text-h1 text-mr-text">{record.batchId}</h1>
          <p className="mt-1 text-body text-mr-text-muted">{record.productName || record.productId} · lot {record.lotNumber}</p>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/verify/${encodeURIComponent(record.batchId)}`} className="inline-flex h-9 items-center rounded-md border border-mr-border bg-mr-surface px-4 text-sm font-medium text-mr-text hover:bg-mr-surface-subtle">
            Public record
          </Link>
          {canTransfer ? (
            <Link href={`/app/transfers/new?batch=${encodeURIComponent(record.batchId)}`} className="inline-flex h-9 items-center gap-1.5 rounded-md bg-mr-brand-strong px-4 text-sm font-medium text-white hover:bg-mr-brand-hover">
              <RotateCcw aria-hidden className="size-4" /> Transfer units
            </Link>
          ) : available > 0 && record.recalled ? (
            <Button variant="secondary" size="md" disabled title="New transfers and acceptances are blocked under an active recall.">
              Transfer units
            </Button>
          ) : null}
        </div>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Package aria-hidden className="size-5 text-mr-text-muted" /> Your custody
          </CardTitle>
        </CardHeader>
        <CardContent>
          {inventory.state.kind === "loading" ? (
            <p className="text-sm text-mr-text-muted">Reading your inventory position…</p>
          ) : inventory.state.kind === "error" ? (
            <ReadFailure result={{ status: "rpc_error", message: inventory.state.message }} onRetry={inventory.reload} />
          ) : custody && custody.status === "ok" ? (
            <DefinitionList
              items={[
                { label: "Available", value: custody.value.available.toLocaleString("en-US") },
                { label: "Reserved", value: custody.value.reserved.toLocaleString("en-US") },
                { label: "Total", value: (custody.value.available + custody.value.reserved).toLocaleString("en-US") },
              ]}
            />
          ) : custody && custody.status === "not_found" ? (
            <p className="text-sm text-mr-text-muted">No custody recorded for your organization on this batch.</p>
          ) : (
            <p className="text-sm text-mr-text-muted">Inventory position unavailable.</p>
          )}
        </CardContent>
      </Card>

      {record.recalled ? (
        <Notice tone="danger" title="Batch is under active recall">
          Transfers and acceptances are blocked by the realm while the recall is active. Your organization can acknowledge the recall from the recalls screen.
        </Notice>
      ) : null}

      <BatchVerificationReport record={record} batch={batch} product={product} />
    </div>
  );
}
