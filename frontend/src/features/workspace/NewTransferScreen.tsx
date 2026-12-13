"use client";

import { useEffect, useMemo, useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Info, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
import { TxStatusPanel } from "@/features/blockchain/TxStatusPanel";
import { useRealmTx } from "@/features/blockchain/useRealmTx";
import { buildInitiateTransferMessage } from "@/features/blockchain/writes";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure } from "@/features/shared/ReadFailure";
import { TraversalNotice } from "@/features/shared/TraversalNotice";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { useActiveOrg } from "./useActiveOrg";
import { loadInventoryContext, type InventoryContext } from "@/lib/gno/derived";
import type { MedRelayReader, ReadResult } from "@/lib/gno/adapter";
import type { Organization, Transfer } from "@/lib/types/medrelay";

interface TransferOptions {
  inventory: InventoryContext;
  organizations: ReadResult<Organization[]>;
}

async function loadOptions(reader: MedRelayReader, orgId: string): Promise<TransferOptions> {
  const [inventory, organizations] = await Promise.all([
    loadInventoryContext(reader, orgId),
    reader.listOrganizations(),
  ]);
  return { inventory, organizations };
}

export function NewTransferScreen({ initialBatchId = "" }: { initialBatchId?: string }) {
  const org = useActiveOrg();
  const { config, reader } = useRealm();
  const resource = useResource(
    () => (org ? loadOptions(reader, org.id) : Promise.reject(new Error("No organization identity."))),
    org?.id ?? "",
  );

  const [values, setValues] = useState({
    transferId: "",
    batchId: initialBatchId,
    recipientId: "",
    quantity: "",
  });

  useEffect(() => {
    setValues((current) => (current.batchId || !initialBatchId ? current : { ...current, batchId: initialBatchId }));
  }, [initialBatchId]);

  const inventory = resource.state.kind === "ok" ? resource.state.data.inventory : null;
  const organizations = resource.state.kind === "ok" ? resource.state.data.organizations : null;

  const selectableBatches = useMemo(() => {
    if (!inventory) return [];
    return inventory.held.filter((row) => row.position.available > 0 && !row.batch?.recalled);
  }, [inventory]);

  const recipients = useMemo(() => {
    if (!organizations || organizations.status !== "ok" || !org) return [];
    return organizations.value.filter((organization) => organization.status === "Active" && organization.id !== org.id);
  }, [organizations, org]);

  const selected = selectableBatches.find((row) => row.position.batchId === values.batchId) ?? null;
  const available = selected?.position.available ?? 0;
  const requested = Number(values.quantity);
  const validQuantity = Number.isSafeInteger(requested) && requested > 0 && requested <= available;

  const blocker = !org
    ? "No organization identity."
    : org.status !== "Active"
      ? `Your organization is ${org.status}; transfers require an active organization.`
      : null;

  const tx = useRealmTx<Transfer>({
    blocker,
    build: (caller) => {
      if (!org) throw new Error("No organization identity.");
      if (!values.batchId) throw new Error("Choose a batch with available units.");
      if (!selected) throw new Error("The selected batch has no available units or is under recall.");
      if (!values.recipientId) throw new Error("Choose an active recipient organization.");
      if (!validQuantity) {
        throw new Error(
          available > 0
            ? `Quantity must be a whole number between 1 and ${available.toLocaleString("en-US")}.`
            : "The selected batch has no available units.",
        );
      }
      return buildInitiateTransferMessage(
        { caller, realmPath: config.realmPath },
        {
          id: values.transferId,
          batchId: values.batchId,
          senderId: org.id,
          recipientId: values.recipientId,
          quantity: values.quantity,
        },
      );
    },
    readBack: (realmReader) => realmReader.getTransfer(values.transferId.trim()),
    onConfirmed: resource.reload,
  });

  function update(name: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function suggestId() {
    update("transferId", `tr-${Date.now().toString(36)}`);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void tx.submit();
  }

  if (!org) return <Notice tone="warning" title="No organization identity">The workspace could not resolve your organization.</Notice>;
  if (org.status !== "Active") {
    return (
      <Notice tone="warning" title={`Organization is ${org.status}`}>
        Transfers require an active organization. The workspace shell closes for pending or suspended organizations.
      </Notice>
    );
  }
  if (resource.state.kind === "loading") return <LoadingPanel label="Reading inventory and organizations…" />;
  if (resource.state.kind === "error") {
    return <ReadFailure result={{ status: "rpc_error", message: resource.state.message }} onRetry={resource.reload} />;
  }

  const data = resource.state.data;
  if (data.inventory.positionsResult.status === "not_found") {
    return (
      <Notice tone="neutral" title="No inventory recorded">
        The realm answered with no inventory positions for {org.name}. A transfer needs available units.
      </Notice>
    );
  }
  if (data.inventory.positionsResult.status !== "ok") {
    return <ReadFailure result={data.inventory.positionsResult} onRetry={resource.reload} />;
  }

  const recipientOrg = recipients.find((organization) => organization.id === values.recipientId) ?? null;

  if (selectableBatches.length === 0) {
    return (
      <Notice tone="neutral" title="No transferable inventory">
        You have no batch positions with available units outside an active recall. Inventory is created when a batch is
        registered or a transfer is accepted.{" "}
        <Link href="/app/inventory" className="font-medium underline">
          Open inventory
        </Link>
      </Notice>
    );
  }

  if (data.organizations.status === "not_found" || recipients.length === 0) {
    return (
      <Notice tone="warning" title="No active recipients">
        A transfer recipient must be an active organization other than your own. The regulator approves organizations
        in the regulator console; this list is empty until another organization is active.
      </Notice>
    );
  }
  if (data.organizations.status !== "ok") return <ReadFailure result={data.organizations} onRetry={resource.reload} />;

  const confirmedState = tx.state.kind === "confirmed" ? tx.state : null;

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-h1 text-mr-text">New transfer</h1>
        <p className="mt-1 text-body text-mr-text-muted">
          Reserve units from {org.name} and offer them to another active organization. The recipient must accept before
          custody moves.
        </p>
      </div>

      <TraversalNotice report={data.inventory.report} />

      <Card>
        <CardHeader>
          <CardTitle>Transfer details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
              <div className="flex-1">
                <Input
                  label="Transfer ID"
                  value={values.transferId}
                  onChange={(event) => update("transferId", event.target.value)}
                  placeholder="tr-amx-0001"
                  hint="Globally unique; 1–64 characters: letters, digits, - or _"
                  autoComplete="off"
                  spellCheck={false}
                  required
                />
              </div>
              <Button type="button" variant="secondary" size="md" onClick={suggestId}>
                Suggest ID
              </Button>
            </div>

            <Select
              label="Batch"
              value={values.batchId}
              onChange={(event) => update("batchId", event.target.value)}
              options={selectableBatches.map((row) => ({
                value: row.position.batchId,
                label: `${row.product?.name ?? row.position.batchId} · ${row.position.batchId} · ${row.position.available.toLocaleString("en-US")} available`,
              }))}
              placeholder="Choose a batch"
              required
            />

            <Select
              label="Recipient"
              value={values.recipientId}
              onChange={(event) => update("recipientId", event.target.value)}
              options={recipients.map((organization) => ({
                value: organization.id,
                label: `${organization.name} (${organization.type})`,
              }))}
              placeholder="Choose an active recipient"
              required
            />

            <Input
              label="Quantity"
              type="number"
              min={1}
              max={available || undefined}
              step={1}
              value={values.quantity}
              onChange={(event) => update("quantity", event.target.value)}
              placeholder={available > 0 ? `Up to ${available.toLocaleString("en-US")}` : "No available units"}
              hint={selected ? `${available.toLocaleString("en-US")} units available in this position` : "Choose a batch first"}
              required
            />

            <div className="rounded-md border border-mr-border bg-mr-surface-subtle p-3 text-sm">
              <p className="font-medium text-mr-text">Preview</p>
              <dl className="mt-2 grid gap-1 text-mr-text-muted">
                <div className="flex justify-between gap-3">
                  <dt>Sender</dt>
                  <dd className="text-mr-text">{org.name}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>Recipient</dt>
                  <dd className="text-mr-text">{recipientOrg ? recipientOrg.name : "—"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>Batch</dt>
                  <dd className="font-mono text-mr-text">{values.batchId || "—"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>Quantity</dt>
                  <dd className="tabular-nums text-mr-text">{values.quantity || "—"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>After initiating</dt>
                  <dd className="tabular-nums text-mr-text">
                    {selected && validQuantity
                      ? `${(available - requested).toLocaleString("en-US")} available · ${(selected.position.reserved + requested).toLocaleString("en-US")} reserved`
                      : "—"}
                  </dd>
                </div>
              </dl>
            </div>

            <div className="rounded-md border border-mr-border bg-mr-surface p-3 text-sm text-mr-text-muted">
              <p className="flex items-start gap-2">
                <Info aria-hidden className="mt-0.5 size-4 shrink-0" />
                <span>
                  Available decreases and reserved increases immediately. Custody moves only when the recipient accepts.
                  A transfer does not expire, and there is no partial acceptance or cancellation by the recipient.
                </span>
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={tx.busy} loading={tx.busy} icon={<Send aria-hidden className="size-4" />}>
                Initiate transfer
              </Button>
              <Link href="/app/transfers" className="text-sm font-medium text-mr-text-muted hover:underline">
                Cancel
              </Link>
            </div>
            {tx.blocker ? <p className="text-xs text-mr-warning">{tx.blocker}</p> : null}
          </form>
        </CardContent>
      </Card>

      <TxStatusPanel state={tx.state} />

      {confirmedState ? (
        <Notice tone="info" title="Transfer initiated">
          <p className="flex items-start gap-2">
            <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-mr-success" />
            <span>
              Confirmed in block {confirmedState.height}. Units are reserved until the recipient acts.{" "}
              <Link href={`/app/transfers/${encodeURIComponent(values.transferId.trim())}`} className="font-medium underline">
                Open the transfer
              </Link>
              .
            </span>
          </p>
        </Notice>
      ) : null}
    </div>
  );
}
