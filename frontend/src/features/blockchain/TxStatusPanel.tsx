"use client";

import { AlertTriangle, CheckCircle2, Clock, Loader2, ShieldAlert, XCircle } from "lucide-react";
import { CopyId } from "@/components/ui/CopyId";
import { cn } from "@/lib/utils/cn";
import type { RealmTxState } from "./useRealmTx";

function Row({
  tone,
  icon,
  title,
  children,
}: {
  tone: "neutral" | "success" | "warning" | "danger";
  icon: React.ReactNode;
  title: string;
  children: React.ReactNode;
}) {
  const tones = {
    neutral: "border-mr-border bg-mr-surface-subtle text-mr-text",
    success: "border-mr-success/20 bg-mr-success-soft text-mr-success",
    warning: "border-mr-warning/20 bg-mr-warning-soft text-mr-warning",
    danger: "border-mr-danger/20 bg-mr-danger-soft text-mr-danger",
  } as const;
  return (
    <div className={cn("flex gap-3 rounded-lg border p-3 text-sm", tones[tone])} role="status" aria-live="polite">
      <span className="mt-0.5 shrink-0" aria-hidden="true">
        {icon}
      </span>
      <div className="min-w-0 flex-1">
        <p className="font-medium">{title}</p>
        <div className="mt-1 break-words text-mr-text-muted">{children}</div>
      </div>
    </div>
  );
}

export function TxStatusPanel<T>({ state }: { state: RealmTxState<T> }) {
  switch (state.kind) {
    case "idle":
      return null;
    case "awaiting_wallet":
      return (
        <Row tone="neutral" icon={<Loader2 className="size-4 animate-spin" />} title="Awaiting wallet approval">
          Approve the transaction in Adena. Nothing has been sent to the chain yet.
        </Row>
      );
    case "submitted":
      return (
        <Row tone="neutral" icon={<Clock className="size-4" />} title="Broadcast — waiting for a block">
          <span className="flex flex-wrap items-center gap-2">
            <span>A transaction hash is not confirmation.</span>
            <CopyId value={state.hash} label="Hash" />
          </span>
        </Row>
      );
    case "rejected":
      return (
        <Row tone="warning" icon={<XCircle className="size-4" />} title="Rejected in the wallet">
          {state.message} Nothing was sent to the chain.
        </Row>
      );
    case "unconfirmed":
      return (
        <Row tone="warning" icon={<Clock className="size-4" />} title="Broadcast, not yet in a block">
          {state.message} The transaction may still be included. Check the hash before retrying.
          <div className="mt-2">
            <CopyId value={state.hash} label="Hash" />
          </div>
        </Row>
      );
    case "failed":
      return (
        <Row
          tone="danger"
          icon={<ShieldAlert className="size-4" />}
          title={state.hash ? "Transaction failed" : "Not sent"}
        >
          {state.message}
          {state.hash ? (
            <div className="mt-2">
              <CopyId value={state.hash} label="Hash" />
            </div>
          ) : null}
        </Row>
      );
    case "confirmed":
      return (
        <Row
          tone="success"
          icon={<CheckCircle2 className="size-4" />}
          title={`Confirmed in block ${state.height || "—"}`}
        >
          The node reports the transaction in a block.
          <div className="mt-2">
            <CopyId value={state.hash} label="Hash" />
          </div>
          {state.readBackMessage ? (
            <p className="mt-2 flex items-start gap-1.5 text-mr-warning">
              <AlertTriangle className="mt-0.5 size-3.5 shrink-0" aria-hidden="true" />
              Confirmed, but the updated record could not be read back yet: {state.readBackMessage}
            </p>
          ) : null}
        </Row>
      );
    default:
      return null;
  }
}
