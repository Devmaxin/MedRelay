"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { ConfirmDialog } from "@/components/ui/Dialog";
import { TxStatusPanel } from "@/features/blockchain/TxStatusPanel";
import { useRealmTx, type RealmTxState } from "@/features/blockchain/useRealmTx";
import type { AdenaContractMessage } from "@/features/wallet/adena";
import type { MedRelayReader, ReadResult } from "@/lib/gno/adapter";

interface ActionButtonProps<T> {
  label: string;
  build: (caller: string, reader: MedRelayReader) => AdenaContractMessage;
  readBack?: (reader: MedRelayReader) => Promise<ReadResult<T>>;
  /** Non-null disables the action and explains why. */
  blocker?: string | null;
  onConfirmed?: (state: Extract<RealmTxState<T>, { kind: "confirmed" }>) => void;
  confirm: {
    title: string;
    description: string;
    confirmText: string;
    variant?: "primary" | "danger";
  };
  variant?: "primary" | "secondary" | "danger" | "ghost";
  size?: "sm" | "md" | "lg";
  disabled?: boolean;
  className?: string;
}

/**
 * A single realm write behind a confirmation dialog.
 *
 * The button never claims success on its own: the embedded status panel shows
 * the wallet step, broadcast, block inclusion, and the optional read-back.
 */
export function ActionButton<T>({
  label,
  build,
  readBack,
  blocker,
  onConfirmed,
  confirm,
  variant = "secondary",
  size = "sm",
  disabled,
  className,
}: ActionButtonProps<T>) {
  const [open, setOpen] = useState(false);
  const tx = useRealmTx<T>({ build, readBack, onConfirmed });

  return (
    <div className={className}>
      <Button
        variant={variant}
        size={size}
        disabled={disabled || Boolean(blocker)}
        onClick={() => setOpen(true)}
      >
        {label}
      </Button>
      <ConfirmDialog
        open={open}
        onOpenChange={setOpen}
        title={confirm.title}
        description={confirm.description}
        confirmText={confirm.confirmText}
        variant={confirm.variant ?? (variant === "danger" ? "danger" : "primary")}
        onConfirm={() => {
          setOpen(false);
          void tx.submit();
        }}
      />
      <div className="mt-2 space-y-2">
        <TxStatusPanel state={tx.state} />
        {blocker ? <p className="text-xs text-mr-text-muted">{blocker}</p> : null}
      </div>
    </div>
  );
}
