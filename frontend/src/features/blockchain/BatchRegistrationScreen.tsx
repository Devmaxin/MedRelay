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
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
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

function StatusPanel({ state }: { state: RegistrationState }) {
  if (state.kind === "idle") return null;

  const row = (icon: React.ReactNode, title: string, body: string, tone: string) => (
    <div className={`flex gap-3 rounded-md border p-3 text-sm ${tone}`}>
      <span className="mt-0.5 shrink-0">{icon}</span>
      <div>
        <p className="font-medium">{title}</p>
        <p className="mt-1 break-words">{body}</p>
      </div>
    </div>
  );

  switch (state.kind) {
    case "awaiting_wallet":
      return row(
        <Loader2 aria-hidden className="size-4 animate-spin" />,
        "Awaiting wallet approval",
        "Approve the transaction in Adena. Nothing has been sent to the chain yet.",
        "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60",
      );
    case "submitted":
      return row(
        <Clock aria-hidden className="size-4" />,
        "Submitted — waiting for a block",
        `Hash ${state.hash}. The wallet returning a hash only means the transaction was broadcast; it is not confirmed yet.`,
        "border-slate-200 bg-slate-50 dark:border-slate-800 dark:bg-slate-900/60",
      );
    case "rejected":
      return row(
        <XCircle aria-hidden className="size-4" />,
        "Rejected in the wallet",
        `${state.message} Nothing was sent to the chain.`,
        "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200",
      );
    case "unconfirmed":
      return row(
        <Clock aria-hidden className="size-4" />,
        "Broadcast, not yet in a block",
        `${state.message} Hash ${state.hash}. The transaction may still be included — check the batch below, or the hash on the node, before retrying.`,
        "border-amber-200 bg-amber-50 text-amber-900 dark:border-amber-900/60 dark:bg-amber-950/40 dark:text-amber-200",
      );
    case "failed":
      return row(
        <ShieldAlert aria-hidden className="size-4" />,
        state.hash ? "Transaction failed" : "Not sent",
        state.hash ? `${state.message} (hash ${state.hash})` : state.message,
        "border-red-200 bg-red-50 text-red-900 dark:border-red-900/60 dark:bg-red-950/40 dark:text-red-200",
      );
    case "confirmed":
      return row(
        <CheckCircle2 aria-hidden className="size-4" />,
        `Confirmed in block ${state.height}`,
        `Hash ${state.hash}. The node reports the transaction in a block.`,
        "border-emerald-200 bg-emerald-50 text-emerald-900 dark:border-emerald-900/60 dark:bg-emerald-950/40 dark:text-emerald-200",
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
    <div className="space-y-6">
      <Card>
        <CardHeader className="flex flex-wrap items-center justify-between gap-3">
          <CardTitle className="flex items-center gap-2">
            <Send aria-hidden className="size-4 text-emerald-600" />
            Register a batch
          </CardTitle>
          <span className="flex items-center gap-1.5 text-xs text-slate-500 dark:text-slate-400">
            <Wallet aria-hidden className="size-3.5" />
            {wallet.account ? (
              <span className="font-mono">{shortenAddress(wallet.account.address)}</span>
            ) : (
              "No wallet connected"
            )}
          </span>
        </CardHeader>
        <CardContent className="space-y-4">
          <p className="text-sm text-slate-600 dark:text-slate-300">
            Calls <code className="font-mono">{config.realmPath}.RegisterBatch</code> on{" "}
            <code className="font-mono">{config.chainId}</code>, signed by the connected wallet, then reads the
            batch back with <code className="font-mono">GetBatchVerification</code>.
          </p>

          <form onSubmit={onSubmit} className="grid gap-4 sm:grid-cols-2">
            {FIELDS.map((field) => (
              <label key={field.name} className="block text-sm">
                <span className="mb-1 block font-medium text-slate-700 dark:text-slate-200">{field.label}</span>
                <Input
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
                  <span className="mt-1 block text-xs text-slate-500 dark:text-slate-400">{field.hint}</span>
                ) : null}
              </label>
            ))}

            <div className="sm:col-span-2 flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={!canSubmit}>
                {busy ? <Loader2 aria-hidden className="size-4 animate-spin" /> : <Send aria-hidden className="size-4" />}
                {state.kind === "awaiting_wallet" ? "Waiting for Adena…" : "Register batch"}
              </Button>
              {state.kind !== "idle" ? (
                <Button variant="ghost" onClick={reset} disabled={busy}>
                  Clear status
                </Button>
              ) : null}
            </div>
          </form>

          {blocker ? (
            <p className="flex items-start gap-2 text-xs text-amber-700 dark:text-amber-300">
              <AlertTriangle aria-hidden className="mt-0.5 size-3.5 shrink-0" />
              <span>{blocker}</span>
            </p>
          ) : (
            <p className="text-xs text-slate-500 dark:text-slate-400">
              Nothing is simulated: the transaction is submitted by Adena and only reported as confirmed once the
              node includes it in a block.
            </p>
          )}

          <StatusPanel state={state} />
        </CardContent>
      </Card>

      {state.kind === "confirmed" && state.verification ? (
        <BatchVerificationReport record={state.verification} />
      ) : null}

      {state.kind === "confirmed" && !state.verification ? (
        <Card>
          <CardContent className="pt-6 text-sm text-slate-600 dark:text-slate-300">
            Confirmed in block {state.height}, but the batch could not be read back yet
            {state.readBackMessage ? `: ${state.readBackMessage}` : "."} Verify it on the{" "}
            <a className="text-emerald-700 hover:underline dark:text-emerald-400" href={`/verify?batch=${encodeURIComponent(values.batchId.trim())}`}>
              verification screen
            </a>
            .
          </CardContent>
        </Card>
      ) : null}
    </div>
  );
}
