"use client";

import Link from "next/link";
import { ArrowUpRight, Package } from "lucide-react";
import { Button } from "@/components/ui/button";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { PageHeader } from "@/components/layout/PageHeader";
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
    () =>
      org ? reader.getInventory(org.id, batchId) : Promise.resolve({ status: "not_found" as const }),
    `${org?.id ?? ""}:${batchId}`,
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

  const { details } = resource.state.data;
  const verification = details.verification;
  if (verification.status === "not_found") {
    return (
      <NotFoundPanel
        title={`No batch with ID “${batchId}” exists.`}
        description="Check the batch ID and the configured chain."
      />
    );
  }
  if (verification.status !== "ok") return <ReadFailure result={verification} onRetry={resource.reload} />;

  const record = verification.value;
  const batch = details.batch && details.batch.status === "ok" ? details.batch.value : null;
  const product = details.product && details.product.status === "ok" ? details.product.value : null;

  const custody = inventory.state.kind === "ok" ? inventory.state.data : null;
  const available = custody && custody.status === "ok" ? custody.value.available : 0;
  const canTransfer = Boolean(org && org.status === "Active" && available > 0 && !record.recalled);

  return (
    <div className="space-y-8">
      <PageHeader
        title={record.batchId}
        description={`${record.productName || record.productId}${record.lotNumber ? ` · lot ${record.lotNumber}` : ""}`}
        badges={[
          ...(record.recalled
            ? [{ label: "Under active recall", tone: "danger" as const }]
            : [{ label: "No active recall", tone: "success" as const }]),
          ...(record.expired ? [{ label: "Expired", tone: "warning" as const }] : []),
        ]}
        actions={
          <>
            <Link
              href={`/verify/${encodeURIComponent(record.batchId)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md border border-mr-border bg-mr-surface px-4 text-[13px] font-medium text-mr-text transition-colors hover:border-mr-border-strong hover:bg-mr-surface-subtle"
            >
              Public record
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
            {canTransfer ? (
              <Link
                href={`/app/transfers/new?batch=${encodeURIComponent(record.batchId)}`}
                className="inline-flex h-9 items-center rounded-md bg-mr-text px-4 text-[13px] font-medium text-mr-text-inverse transition-opacity hover:opacity-90"
              >
                Transfer units
              </Link>
            ) : available > 0 && record.recalled ? (
              <Button
                variant="secondary"
                size="md"
                disabled
                title="New transfers and acceptances are blocked under an active recall."
              >
                Transfer units
              </Button>
            ) : null}
          </>
        }
      />

      {record.recalled ? (
        <Notice tone="danger" title="Batch is under active recall">
          Transfers and acceptances are blocked by the realm while the recall is active. Your
          organization can acknowledge the recall from the recalls screen.
        </Notice>
      ) : null}

      <section aria-labelledby="custody">
        <h2 id="custody" className="flex items-center gap-2 text-caption text-mr-text-subtle">
          <Package className="h-3.5 w-3.5" aria-hidden="true" /> Your custody
        </h2>
        <div className="mt-3 max-w-2xl">
          {inventory.state.kind === "loading" ? (
            <p className="text-[13px] text-mr-text-muted">Reading your inventory position…</p>
          ) : inventory.state.kind === "error" ? (
            <ReadFailure
              result={{ status: "rpc_error", message: inventory.state.message }}
              onRetry={inventory.reload}
            />
          ) : custody && custody.status === "ok" ? (
            <dl className="grid grid-cols-3 gap-4">
              {[
                ["Available", custody.value.available],
                ["Reserved", custody.value.reserved],
                ["Total", custody.value.available + custody.value.reserved],
              ].map(([label, value]) => (
                <div key={String(label)}>
                  <dt className="text-[11px] font-semibold uppercase tracking-[0.06em] text-mr-text-subtle">
                    {label}
                  </dt>
                  <dd className="mt-1 font-display text-[24px] font-semibold leading-none tabular-nums text-mr-text">
                    {(value as number).toLocaleString("en-US")}
                  </dd>
                </div>
              ))}
            </dl>
          ) : custody && custody.status === "not_found" ? (
            <p className="text-[13px] text-mr-text-muted">
              No custody recorded for your organization on this batch.
            </p>
          ) : (
            <p className="text-[13px] text-mr-text-muted">Inventory position unavailable.</p>
          )}
        </div>
      </section>

      <section aria-labelledby="verification" className="border-t border-mr-border pt-8">
        <div className="mb-5 flex flex-wrap items-baseline justify-between gap-2">
          <h2 id="verification" className="text-[17px] font-semibold tracking-[-0.015em] text-mr-text">
            Public verification record
          </h2>
          <span className="text-[12px] text-mr-text-subtle">Same record any reader sees</span>
        </div>
        <BatchVerificationReport record={record} batch={batch} product={product} />
      </section>

      {batch ? (
        <section aria-labelledby="registration" className="border-t border-mr-border pt-7">
          <h2 id="registration" className="text-caption text-mr-text-subtle">
            Registration facts
          </h2>
          <div className="mt-3 max-w-2xl">
            <DefinitionList
              items={[
                { label: "Batch ID", value: batch.id, mono: true },
                { label: "Product ID", value: batch.productId, mono: true },
                { label: "Registered at", value: batch.registeredAt ?? "—" },
                { label: "Registered by", value: batch.registeredBy, mono: true },
              ]}
            />
          </div>
        </section>
      ) : null}
    </div>
  );
}
