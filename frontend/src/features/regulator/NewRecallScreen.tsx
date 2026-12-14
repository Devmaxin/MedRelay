"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Loader2, Search, Send, ShieldAlert } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { Input, Select, Textarea } from "@/components/ui/input";
import { PageHeader } from "@/components/layout/PageHeader";
import { TxStatusPanel } from "@/features/blockchain/TxStatusPanel";
import { useRealmTx } from "@/features/blockchain/useRealmTx";
import { buildIssueRecallMessage } from "@/features/blockchain/writes";
import { Notice } from "@/features/shared/PageState";
import { useRealm } from "@/features/shared/useRealm";
import type { BatchVerification, Recall } from "@/lib/types/medrelay";
import type { ReadResult } from "@/lib/gno/adapter";
import { formatCalendarDate } from "@/lib/utils/format";

export function NewRecallScreen() {
  const { config, reader } = useRealm();
  const [values, setValues] = useState({ recallId: "", batchId: "", reason: "", severity: "High" });
  const [verified, setVerified] = useState<{
    batchId: string;
    result: ReadResult<BatchVerification>;
  } | null>(null);
  const [verifying, setVerifying] = useState(false);

  const currentVerification =
    verified && verified.batchId === values.batchId.trim() ? verified.result : null;

  const batchAlreadyRecalled = Boolean(
    currentVerification && currentVerification.status === "ok" && currentVerification.value.recalled,
  );

  const tx = useRealmTx<Recall>({
    blocker: batchAlreadyRecalled
      ? "This batch already has an active recall. Clear it before issuing another."
      : null,
    build: (caller) =>
      buildIssueRecallMessage(
        { caller, realmPath: config.realmPath },
        {
          id: values.recallId,
          batchId: values.batchId,
          reason: values.reason,
          severity: values.severity,
        },
      ),
    readBack: (realmReader) => realmReader.getRecall(values.recallId.trim()),
  });

  function update(name: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  async function verifyBatch() {
    const batchId = values.batchId.trim();
    if (!batchId) return;
    setVerifying(true);
    const result = await reader.getBatchVerification(batchId);
    setVerified({ batchId, result });
    setVerifying(false);
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void tx.submit();
  }

  const confirmedState = tx.state.kind === "confirmed" ? tx.state : null;

  return (
    <div className="container-form-panel space-y-8">
      <PageHeader
        title="Issue recall"
        description="Put a batch under an active recall. This immediately blocks new transfers and acceptance for the batch."
      />

      <form onSubmit={onSubmit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Recall ID"
            value={values.recallId}
            onChange={(event) => update("recallId", event.target.value)}
            placeholder="recall-001"
            hint="Globally unique; letters, digits, - or _"
            autoComplete="off"
            spellCheck={false}
            required
          />
          <Select
            label="Severity"
            value={values.severity}
            onChange={(event) => update("severity", event.target.value)}
            options={[
              { value: "Low", label: "Low" },
              { value: "Medium", label: "Medium" },
              { value: "High", label: "High" },
              { value: "Critical", label: "Critical" },
            ]}
            required
          />
        </div>

        <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Batch ID"
              value={values.batchId}
              onChange={(event) => update("batchId", event.target.value)}
              placeholder="batch-amx-001"
              hint="The batch must exist and have no active recall"
              autoComplete="off"
              spellCheck={false}
              required
            />
          </div>
          <Button
            type="button"
            variant="secondary"
            size="md"
            onClick={() => void verifyBatch()}
            disabled={verifying || values.batchId.trim().length === 0}
          >
            {verifying ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Search className="h-4 w-4" aria-hidden="true" />
            )}
            Check batch
          </Button>
        </div>

        <Textarea
          label="Reason"
          value={values.reason}
          onChange={(event) => update("reason", event.target.value)}
          placeholder="Why is this batch being recalled?"
          characterLimit={512}
          rows={4}
          required
        />

        {currentVerification ? <BatchCheck result={currentVerification} /> : null}

        <div className="rounded-lg bg-mr-danger-soft px-4 py-3.5 ring-1 ring-mr-danger/20">
          <p className="flex items-start gap-2 text-[12.5px] leading-relaxed text-mr-text-muted">
            <ShieldAlert className="mt-0.5 h-4 w-4 shrink-0 text-mr-danger" aria-hidden="true" />
            <span>
              A recall immediately blocks new transfers and acceptance for the batch. Pending
              transfers can still be rejected or cancelled, and the regulator can resolve them. One
              active recall is allowed per batch; there is no recall edit.
            </span>
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-mr-border pt-5">
          <Button
            type="submit"
            variant="danger"
            disabled={tx.busy}
            loading={tx.busy}
            icon={<Send className="h-4 w-4" aria-hidden="true" />}
          >
            Issue recall
          </Button>
          <Link
            href="/regulator/recalls"
            className="text-[13px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
          >
            Cancel
          </Link>
        </div>
        {tx.blocker ? <p className="text-[12.5px] text-mr-warning">{tx.blocker}</p> : null}
      </form>

      <TxStatusPanel state={tx.state} />

      {confirmedState ? (
        <Notice tone="info" title="Recall issued">
          <p className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-mr-success" aria-hidden="true" />
            <span>
              Confirmed in block {confirmedState.height}. Batch {values.batchId.trim()} is under an
              active recall.{" "}
              <Link
                href={`/regulator/recalls/${encodeURIComponent(values.recallId.trim())}`}
                className="font-medium underline"
              >
                Open the recall oversight
              </Link>
              .
            </span>
          </p>
        </Notice>
      ) : null}
    </div>
  );
}

function BatchCheck({ result }: { result: ReadResult<BatchVerification> }) {
  if (result.status === "not_found") {
    return (
      <Notice tone="warning" title="Batch not found">
        The realm reports no batch with that ID. Check the ID and the configured chain.
      </Notice>
    );
  }
  if (result.status !== "ok") {
    return (
      <Notice tone="danger" title="Batch check failed">
        {result.message}
      </Notice>
    );
  }

  const record = result.value;
  return (
    <div className="rounded-lg bg-mr-surface-subtle px-4 py-4 ring-1 ring-mr-border">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <p className="text-[12.5px] font-medium text-mr-text">Batch check</p>
        {record.recalled ? (
          <Badge tone="danger">Already under active recall</Badge>
        ) : (
          <Badge tone="success">No active recall</Badge>
        )}
      </div>
      <div className="mt-3">
        <DefinitionList
          items={[
            { label: "Batch", value: record.batchId, mono: true },
            { label: "Product", value: record.productName || record.productId },
            { label: "Manufacturer", value: record.manufacturerName || record.manufacturerId },
            { label: "Lot", value: record.lotNumber, mono: true },
            { label: "Expiry", value: formatCalendarDate(record.expiryDate) },
            { label: "Initial quantity", value: record.initialQuantity.toLocaleString("en-US") },
          ]}
        />
      </div>
    </div>
  );
}
