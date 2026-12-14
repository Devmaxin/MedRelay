"use client";

import { useState, type FormEvent } from "react";
import {
  AlertTriangle,
  CheckCircle2,
  Clock,
  Loader2,
  Send,
  ShieldAlert,
  Wallet,
  XCircle,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { PageHeader } from "@/components/layout/PageHeader";
import { getGnoConfig } from "@/lib/config/env";
import { shortenAddress } from "@/lib/utils/format";
import { useAdenaWallet } from "@/features/wallet/useAdenaWallet";
import { BatchVerificationReport } from "@/features/verification/BatchVerificationReport";
import { emptyBatchForm, useRegisterBatch, type BatchFormValues } from "./useRegisterBatch";
import type { RegistrationState } from "./registrationFlow";

const FIELDS: Array<{
  name: keyof BatchFormValues;
  label: string;
  type: "text" | "date" | "number";
  placeholder?: string;
  hint?: string;
}> = [
  { name: "batchId", label: "Batch ID", type: "text", placeholder: "batch-amx-007" },
  { name: "productId", label: "Product ID", type: "text", placeholder: "prod-amx" },
  { name: "lotNumber", label: "Lot number", type: "text", placeholder: "LOT-B7" },
  { name: "manufactureDate", label: "Manufacture date", type: "date", hint: "Sent as YYYY-MM-DD" },
  { name: "expiryDate", label: "Expiry date", type: "date", hint: "Sent as YYYY-MM-DD" },
  { name: "quantity", label: "Initial quantity", type: "number", placeholder: "1000" },
];

type Tone = "neutral" | "warning" | "danger" | "success" | "info";

const toneStyles: Record<Tone, { shell: string; icon: string }> = {
  neutral: { shell: "bg-mr-surface-subtle text-mr-text-muted", icon: "text-mr-text-subtle" },
  info: { shell: "bg-mr-info-soft text-mr-info", icon: "text-mr-info" },
  warning: { shell: "bg-mr-warning-soft text-mr-warning", icon: "text-mr-warning" },
  danger: { shell: "bg-mr-danger-soft text-mr-danger", icon: "text-mr-danger" },
  success: { shell: "bg-mr-success-soft text-mr-success", icon: "text-mr-success" },
};

function StatusRow({
  icon,
  title,
  body,
  tone,
}: {
  icon: React.ReactNode;
  title: string;
  body: string;
  tone: Tone;
}) {
  return (
    <div className={cn("flex items-start gap-3 rounded-lg px-4 py-3.5", toneStyles[tone].shell)}>
      <span className={cn("mt-0.5 shrink-0", toneStyles[tone].icon)}>{icon}</span>
      <div className="min-w-0 text-[13px] leading-relaxed">
        <p className="font-medium text-mr-text">{title}</p>
        <p className="mt-0.5 break-words text-mr-text-muted">{body}</p>
      </div>
    </div>
  );
}

function StatusPanel({ state }: { state: RegistrationState }) {
  if (state.kind === "idle") return null;

  switch (state.kind) {
    case "awaiting_wallet":
      return (
        <StatusRow
          icon={<Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />}
          title="Awaiting wallet approval"
          body="Approve the transaction in Adena. Nothing has been sent to the chain yet."
          tone="info"
        />
      );
    case "submitted":
      return (
        <StatusRow
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          title="Submitted — waiting for a block"
          body={`Hash ${state.hash}. The wallet returning a hash only means the transaction was broadcast; it is not confirmed yet.`}
          tone="info"
        />
      );
    case "rejected":
      return (
        <StatusRow
          icon={<XCircle className="h-4 w-4" aria-hidden="true" />}
          title="Rejected in the wallet"
          body={`${state.message} Nothing was sent to the chain.`}
          tone="warning"
        />
      );
    case "unconfirmed":
      return (
        <StatusRow
          icon={<Clock className="h-4 w-4" aria-hidden="true" />}
          title="Broadcast, not yet in a block"
          body={`${state.message} Hash ${state.hash}. The transaction may still be included — check the batch below, or the hash on the node, before retrying.`}
          tone="warning"
        />
      );
    case "failed":
      return (
        <StatusRow
          icon={<ShieldAlert className="h-4 w-4" aria-hidden="true" />}
          title={state.hash ? "Transaction failed" : "Not sent"}
          body={state.hash ? `${state.message} (hash ${state.hash})` : state.message}
          tone="danger"
        />
      );
    case "confirmed":
      return (
        <StatusRow
          icon={<CheckCircle2 className="h-4 w-4" aria-hidden="true" />}
          title={`Confirmed in block ${state.height}`}
          body={`Hash ${state.hash}. The node reports the transaction in a block.`}
          tone="success"
        />
      );
    default:
      return null;
  }
}

export function BatchRegistrationScreen() {
  const config = getGnoConfig();
  const wallet = useAdenaWallet();
  const { state, busy, blocker, submit, reset } = useRegisterBatch();
  const [values, setValues] = useState<BatchFormValues>(emptyBatchForm);

  function update(name: keyof BatchFormValues, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void submit(values);
  }

  const canSubmit = blocker === null && !busy;

  return (
    <div className="container-form-panel space-y-8">
      <PageHeader
        title="Register a batch"
        description="Calls RegisterBatch with the connected wallet, then reads the batch back with GetBatchVerification. Nothing is simulated."
      />

      <div className="flex items-center gap-1.5 text-[12px] text-mr-text-subtle">
        <Wallet className="h-3.5 w-3.5" aria-hidden="true" />
        {wallet.account ? (
          <span className="font-mono text-mr-text-muted">{shortenAddress(wallet.account.address)}</span>
        ) : (
          "No wallet connected"
        )}
      </div>

      <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
        {FIELDS.map((field) => (
          <div key={field.name}>
            <label
              htmlFor={`reg-${field.name}`}
              className="mb-1.5 block text-[12.5px] font-medium text-mr-text"
            >
              {field.label}
            </label>
            <Input
              id={`reg-${field.name}`}
              name={field.name}
              type={field.type}
              value={values[field.name]}
              onChange={(event) => update(field.name, event.target.value)}
              placeholder={field.placeholder}
              autoComplete="off"
              spellCheck={false}
              min={field.type === "number" ? 1 : undefined}
              step={field.type === "number" ? 1 : undefined}
            />
            {field.hint ? (
              <span className="mt-1 block text-[12px] text-mr-text-subtle">{field.hint}</span>
            ) : null}
          </div>
        ))}

        <div className="flex flex-wrap items-center gap-x-4 gap-y-3 border-t border-mr-border pt-5 sm:col-span-2">
          <Button type="submit" disabled={!canSubmit}>
            {busy ? (
              <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" />
            ) : (
              <Send className="h-4 w-4" aria-hidden="true" />
            )}
            {state.kind === "awaiting_wallet" ? "Waiting for Adena…" : "Register batch"}
          </Button>
          {state.kind !== "idle" ? (
            <Button variant="ghost" onClick={reset} disabled={busy}>
              Clear status
            </Button>
          ) : null}
          <span className="text-[12px] text-mr-text-subtle">
            <span className="font-mono">{config.chainId}</span> ·{" "}
            <span className="font-mono">{config.realmPath}</span>
          </span>
        </div>
      </form>

      {blocker ? (
        <p className="flex items-start gap-2 rounded-lg bg-mr-warning-soft px-4 py-3 text-[12.5px] text-mr-warning">
          <AlertTriangle className="mt-0.5 h-3.5 w-3.5 shrink-0" aria-hidden="true" />
          <span>{blocker}</span>
        </p>
      ) : (
        <p className="text-[12px] leading-relaxed text-mr-text-subtle">
          The transaction is submitted by Adena and is only reported as confirmed once the node
          includes it in a block.
        </p>
      )}

      <StatusPanel state={state} />

      {state.kind === "confirmed" && state.verification ? (
        <BatchVerificationReport record={state.verification} />
      ) : null}

      {state.kind === "confirmed" && !state.verification ? (
        <div className="rounded-lg border border-dashed border-mr-border px-5 py-6 text-[13px] leading-relaxed text-mr-text-muted">
          Confirmed in block {state.height}, but the batch could not be read back yet
          {state.readBackMessage ? `: ${state.readBackMessage}` : "."} Verify it on the{" "}
          <a
            className="font-medium text-mr-text underline-offset-4 hover:underline"
            href={`/verify?batch=${encodeURIComponent(values.batchId.trim())}`}
          >
            verification screen
          </a>
          .
        </div>
      ) : null}
    </div>
  );
}
