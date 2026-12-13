"use client";

import { useState } from "react";
import Link from "next/link";
import { AlertTriangle, ClipboardCheck, Package, ShieldCheck } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { CopyId } from "@/components/ui/CopyId";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { Input } from "@/components/ui/input";
import { ActionButton } from "@/features/shared/ActionButton";
import { LoadingPanel, Notice, ProvenanceLegend } from "@/features/shared/PageState";
import { ReadFailure, NotFoundPanel } from "@/features/shared/ReadFailure";
import { RecallStatusBadge, SeverityStatusBadge } from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { useActiveOrg } from "./useActiveOrg";
import {
  buildAcknowledgeRecallMessage,
  buildSubmitRecallResponseMessage,
} from "@/features/blockchain/writes";
import { formatTimestamp } from "@/lib/utils/format";
import type { MedRelayReader, ReadResult } from "@/lib/gno/adapter";
import type {
  Batch,
  InventoryPosition,
  Product,
  Recall,
  RecallOversight,
  RecallResponse,
  Transfer,
} from "@/lib/types/medrelay";

interface RecallDetail {
  recall: ReadResult<Recall>;
  batch: ReadResult<Batch> | null;
  product: ReadResult<Product> | null;
  inventory: ReadResult<InventoryPosition>;
  oversight: ReadResult<RecallOversight>;
  transfers: ReadResult<Transfer[]>;
}

async function loadRecall(reader: MedRelayReader, orgId: string, recallId: string): Promise<RecallDetail> {
  const recall = await reader.getRecall(recallId);
  if (recall.status !== "ok") {
    return {
      recall,
      batch: null,
      product: null,
      inventory: { status: "not_found" },
      oversight: { status: "not_found" },
      transfers: { status: "not_found" },
    };
  }

  const record = recall.value;
  const [batch, oversight, inventory, transfers] = await Promise.all([
    reader.getBatch(record.batchId),
    reader.getRecallOversight(record.recallId),
    reader.getInventory(orgId, record.batchId),
    reader.listTransfersByOrganization(orgId),
  ]);

  const product = batch.status === "ok" ? await reader.getProduct(batch.value.productId) : null;

  return { recall, batch, product, inventory, oversight, transfers };
}

function parseQuantity(value: string): number | null {
  const parsed = Number(value.trim());
  if (!Number.isSafeInteger(parsed) || parsed < 0) return null;
  return parsed;
}

export function WorkspaceRecallDetailScreen({ recallId }: { recallId: string }) {
  const org = useActiveOrg();
  const { reader, config } = useRealm();
  const resource = useResource(
    () => (org ? loadRecall(reader, org.id, recallId) : Promise.reject(new Error("No organization identity."))),
    `${org?.id ?? ""}:${recallId}`,
  );

  const [values, setValues] = useState({
    quarantined: "0",
    dispensedBeforeRecall: "0",
    damaged: "0",
    returned: "0",
  });

  const detail = resource.state.kind === "ok" ? resource.state.data : null;

  const holding = detail && detail.inventory.status === "ok"
    ? detail.inventory.value.available + detail.inventory.value.reserved
    : null;

  if (!org) return <Notice tone="warning" title="No organization identity">The workspace could not resolve your organization.</Notice>;
  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return <ReadFailure result={{ status: "rpc_error", message: resource.state.message }} onRetry={resource.reload} />;
  }
  if (!detail) return null;

  if (detail.recall.status === "not_found") {
    return (
      <NotFoundPanel
        title={`No recall with ID “${recallId}” exists.`}
        description="Check the recall ID and the configured chain."
        actionLabel="Refresh"
        onAction={resource.reload}
      />
    );
  }
  if (detail.recall.status !== "ok") return <ReadFailure result={detail.recall} onRetry={resource.reload} />;

  const recall = detail.recall.value;
  const batch = detail.batch && detail.batch.status === "ok" ? detail.batch.value : null;
  const product = detail.product && detail.product.status === "ok" ? detail.product.value : null;

  const evidenceAvailable = detail.inventory.status === "ok" || detail.transfers.status === "ok";
  const affected =
    (holding !== null && holding > 0) ||
    (detail.transfers.status === "ok" &&
      detail.transfers.value.some(
        (transfer) =>
          transfer.batchId === recall.batchId &&
          transfer.status === "Accepted" &&
          (transfer.senderId === org.id || transfer.recipientId === org.id),
      ));

  const oversight = detail.oversight.status === "ok" ? detail.oversight.value : null;
  const myAck = oversight?.acknowledgements.find((record) => record.organizationId === org.id) ?? null;
  const myResponse: RecallResponse | null = oversight?.responses.find((record) => record.organizationId === org.id) ?? null;

  const recallActive = recall.status === "Active";

  const parsed = [
    parseQuantity(values.quarantined),
    parseQuantity(values.dispensedBeforeRecall),
    parseQuantity(values.damaged),
    parseQuantity(values.returned),
  ];
  const allValid = parsed.every((value): value is number => value !== null);
  const accountedFor = allValid ? parsed.reduce((sum, value) => sum + value, 0) : null;
  const unreconciled = accountedFor !== null && holding !== null ? holding - accountedFor : null;

  function update(name: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-caption text-mr-text-muted">Recall affecting your organization</p>
          <h1 className="mt-1 flex flex-wrap items-center gap-2 font-mono text-h1 text-mr-text">
            <AlertTriangle aria-hidden className="size-6 text-mr-danger" />
            {recall.recallId}
          </h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <RecallStatusBadge status={recall.status} />
            <SeverityStatusBadge severity={recall.severity} />
            <span className="font-mono text-xs text-mr-text-muted">Batch {recall.batchId}</span>
          </div>
        </div>
        <div className="flex flex-wrap gap-2">
          <Link href={`/app/batches/${encodeURIComponent(recall.batchId)}`} className="inline-flex h-9 items-center rounded-md border border-mr-border bg-mr-surface px-4 text-sm font-medium text-mr-text hover:bg-mr-surface-subtle">
            View batch
          </Link>
          <Link href={`/verify/${encodeURIComponent(recall.batchId)}`} className="inline-flex h-9 items-center rounded-md border border-mr-border bg-mr-surface px-4 text-sm font-medium text-mr-text hover:bg-mr-surface-subtle">
            Public record
          </Link>
        </div>
      </div>

      {!recallActive ? (
        <Notice tone="neutral" title="This recall is cleared">
          No new acknowledgements or responses are accepted for a cleared recall. The stored records remain visible below.
        </Notice>
      ) : !affected ? (
        <Notice tone="warning" title="Your organization is not recorded as affected">
          {evidenceAvailable
            ? "The realm applies a recall to organizations holding units of the batch or appearing on an accepted transfer of it. Your organization does neither, so the realm would reject a report."
            : "Affected status could not be determined because the inventory and transfer reads failed. Retry before reporting."}
        </Notice>
      ) : null}

      <div className="grid gap-4 lg:grid-cols-2">
        <Card className={recallActive ? "border-mr-danger/30" : undefined}>
          <CardHeader>
            <CardTitle>Recall facts</CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <DefinitionList
              items={[
                { label: "Reason", value: recall.reason || "—" },
                { label: "Severity", value: <SeverityStatusBadge severity={recall.severity} /> },
                { label: "Status", value: <RecallStatusBadge status={recall.status} /> },
                { label: "Issued by", value: recall.issuedBy, mono: true },
                { label: "Issued at", value: formatTimestamp(recall.issuedAt) },
                ...(recall.clearedAt ? [{ label: "Cleared at", value: formatTimestamp(recall.clearedAt) }] : []),
                ...(recall.clearedBy ? [{ label: "Cleared by", value: recall.clearedBy, mono: true }] : []),
              ]}
            />
            <div className="flex flex-wrap gap-3 border-t border-mr-border pt-4">
              <CopyId value={recall.recallId} label="Recall ID" />
              <CopyId value={recall.batchId} label="Batch ID" />
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Package aria-hidden className="size-5 text-mr-text-muted" /> Your ledger holding
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-3">
            {detail.inventory.status === "ok" ? (
              <DefinitionList
                items={[
                  { label: "Available", value: detail.inventory.value.available.toLocaleString("en-US") },
                  { label: "Reserved", value: detail.inventory.value.reserved.toLocaleString("en-US") },
                  { label: "Ledger holding", value: holding?.toLocaleString("en-US") ?? "—" },
                ]}
              />
            ) : detail.inventory.status === "not_found" ? (
              <p className="text-sm text-mr-text-muted">No inventory position is recorded for your organization on this batch.</p>
            ) : (
              <ReadFailure result={detail.inventory} onRetry={resource.reload} />
            )}
            <p className="text-xs text-mr-text-muted">
              Holding is Available + Reserved from the ledger, not a physical count.
            </p>
            {batch ? (
              <div className="border-t border-mr-border pt-3 text-sm text-mr-text-muted">
                <p>
                  {product ? product.name : batch.productId} · lot <span className="font-mono">{batch.lotNumber}</span>
                </p>
              </div>
            ) : null}
          </CardContent>
        </Card>
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ClipboardCheck aria-hidden className="size-5 text-mr-text-muted" /> Acknowledgement
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {detail.oversight.status !== "ok" ? (
            <ReadFailure
              result={
                detail.oversight.status === "not_found"
                  ? { status: "malformed", message: "The public oversight record returned no recall." }
                  : detail.oversight
              }
              onRetry={resource.reload}
            />
          ) : myAck ? (
            <Notice tone="info" title="Your organization has acknowledged this recall">
              Recorded at {formatTimestamp(myAck.acknowledgedAt)} by wallet <span className="font-mono">{myAck.wallet}</span>.
              One acknowledgement is allowed per organization; it cannot be edited.
            </Notice>
          ) : (
            <>
              <p className="text-sm text-mr-text-muted">
                Acknowledge that your organization has seen this recall. The realm records this once and it cannot be
                edited.
              </p>
              <ActionButton
                label="Acknowledge recall"
                variant="primary"
                size="md"
                build={(caller) => buildAcknowledgeRecallMessage({ caller, realmPath: config.realmPath }, recall.recallId)}
                readBack={async (realmReader) => {
                  const result = await realmReader.getRecallOversight(recall.recallId);
                  if (result.status !== "ok") return result;
                  const present = result.value.acknowledgements.some((record) => record.organizationId === org.id);
                  if (!present) {
                    return { status: "malformed", message: "the acknowledgement is not visible in the public oversight record yet" };
                  }
                  return result;
                }}
                onConfirmed={resource.reload}
                blocker={
                  !recallActive
                    ? "The recall is cleared; acknowledgements are closed."
                    : !affected
                      ? "Your organization is not recorded as affected by this recall."
                      : null
                }
                confirm={{
                  title: `Acknowledge recall ${recall.recallId}?`,
                  description: "This records that your organization has seen the recall. It cannot be edited or withdrawn.",
                  confirmText: "Acknowledge recall",
                  variant: "primary",
                }}
              />
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <ShieldCheck aria-hidden className="size-5 text-mr-text-muted" /> Disposition response
          </CardTitle>
        </CardHeader>
        <CardContent className="space-y-4">
          {myResponse ? (
            <div className="space-y-3">
              <Notice tone="info" title="Your organization has submitted a response">
                Recorded at {formatTimestamp(myResponse.submittedAt)}. One response is allowed per organization; it cannot
                be edited.
              </Notice>
              <DefinitionList
                items={[
                  { label: "Ledger holding", value: myResponse.ledgerHolding.toLocaleString("en-US") },
                  { label: "Quarantined", value: myResponse.quarantined.toLocaleString("en-US") },
                  { label: "Dispensed before recall", value: myResponse.dispensedBeforeRecall.toLocaleString("en-US") },
                  { label: "Damaged", value: myResponse.damaged.toLocaleString("en-US") },
                  { label: "Returned", value: myResponse.returned.toLocaleString("en-US") },
                  {
                    label: "Unreconciled",
                    value: (
                      <span className={myResponse.unreconciled === 0 ? "text-mr-success" : "text-mr-warning"}>
                        {myResponse.unreconciled.toLocaleString("en-US")}
                      </span>
                    ),
                  },
                ]}
              />
            </div>
          ) : (
            <>
              <p className="text-sm text-mr-text-muted">
                Report what your organization did with the recalled batch. The four quantities are self-reported; the
                realm stores them as claims and cannot verify physical quarantine, dispensing, damage, or returns.
              </p>

              <div className="grid gap-4 sm:grid-cols-2">
                <Input
                  label="Quarantined"
                  type="number"
                  min={0}
                  step={1}
                  value={values.quarantined}
                  onChange={(event) => update("quarantined", event.target.value)}
                  hint="Self-reported physical quantity"
                />
                <Input
                  label="Dispensed before recall"
                  type="number"
                  min={0}
                  step={1}
                  value={values.dispensedBeforeRecall}
                  onChange={(event) => update("dispensedBeforeRecall", event.target.value)}
                  hint="Self-reported"
                />
                <Input
                  label="Damaged"
                  type="number"
                  min={0}
                  step={1}
                  value={values.damaged}
                  onChange={(event) => update("damaged", event.target.value)}
                  hint="Self-reported"
                />
                <Input
                  label="Returned"
                  type="number"
                  min={0}
                  step={1}
                  value={values.returned}
                  onChange={(event) => update("returned", event.target.value)}
                  hint="Self-reported"
                />
              </div>

              <div className="rounded-md border border-mr-border bg-mr-surface-subtle p-3 text-sm">
                <p className="font-medium text-mr-text">Reconciliation preview</p>
                <dl className="mt-2 grid gap-1 text-mr-text-muted">
                  <div className="flex justify-between gap-3">
                    <dt>Ledger holding</dt>
                    <dd className="tabular-nums text-mr-text">{holding !== null ? holding.toLocaleString("en-US") : "Unavailable"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Accounted for (claim sum)</dt>
                    <dd className="tabular-nums text-mr-text">{accountedFor !== null ? accountedFor.toLocaleString("en-US") : "—"}</dd>
                  </div>
                  <div className="flex justify-between gap-3">
                    <dt>Unreconciled</dt>
                    <dd
                      className={
                        unreconciled === null
                          ? "tabular-nums text-mr-text"
                          : unreconciled === 0
                            ? "tabular-nums text-mr-success"
                            : "tabular-nums text-mr-warning"
                      }
                    >
                      {unreconciled !== null ? unreconciled.toLocaleString("en-US") : "—"}
                    </dd>
                  </div>
                </dl>
                {unreconciled !== null && unreconciled !== 0 ? (
                  <p className="mt-2 text-xs text-mr-warning">
                    {unreconciled > 0
                      ? "Positive means ledger stock not accounted for by your claim."
                      : "Negative means your claim accounts for more than the ledger records."}{" "}
                    Either sign is a follow-up flag, not a fact. The realm accepts over-reporting.
                  </p>
                ) : null}
              </div>

              <ActionButton
                label="Submit response"
                variant="primary"
                size="md"
                build={(caller) =>
                  buildSubmitRecallResponseMessage(
                    { caller, realmPath: config.realmPath },
                    {
                      recallId: recall.recallId,
                      quarantined: values.quarantined,
                      dispensedBeforeRecall: values.dispensedBeforeRecall,
                      damaged: values.damaged,
                      returned: values.returned,
                    },
                  )
                }
                readBack={async (realmReader) => {
                  const result = await realmReader.getRecallOversight(recall.recallId);
                  if (result.status !== "ok") return result;
                  const present = result.value.responses.some((record) => record.organizationId === org.id);
                  if (!present) {
                    return { status: "malformed", message: "the response is not visible in the public oversight record yet" };
                  }
                  return result;
                }}
                onConfirmed={resource.reload}
                blocker={
                  !recallActive
                    ? "The recall is cleared; responses are closed."
                    : !affected
                      ? "Your organization is not recorded as affected by this recall."
                      : !allValid
                        ? "Enter a whole number of zero or more in each quantity field."
                        : null
                }
                confirm={{
                  title: `Submit response for ${recall.recallId}?`,
                  description: `Quarantined ${values.quarantined || "0"}, dispensed before recall ${values.dispensedBeforeRecall || "0"}, damaged ${values.damaged || "0"}, returned ${values.returned || "0"}. These are self-reported and stored once.`,
                  confirmText: "Submit response",
                  variant: "primary",
                }}
              />
            </>
          )}
        </CardContent>
      </Card>

      <Card>
        <CardHeader>
          <CardTitle>What this record is — and is not</CardTitle>
        </CardHeader>
        <CardContent>
          <ProvenanceLegend />
          <p className="mt-3 text-xs text-mr-text-muted">
            The recall, acknowledgement, and response records are written by transactions and read back from the realm.
            Response quantities remain self-reported. The ledger does not prove a physical package was recovered.
          </p>
        </CardContent>
      </Card>
    </div>
  );
}
