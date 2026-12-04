"use client";

import { AlertTriangle, LogOut, PlugZap, Wallet } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { shortenAddress } from "@/lib/utils/format";
import { useAdenaWallet } from "./useAdenaWallet";

/**
 * Header control over the shared wallet state: the same connection the
 * registration screen reads, so connecting here unlocks writing there.
 */
export function ConnectWalletButton() {
  const { available, phase, account, error, rejected, network, connect, disconnect } = useAdenaWallet();

  if (!available) {
    return (
      <div className="flex items-center gap-2 text-xs text-slate-500 dark:text-slate-400">
        <Wallet aria-hidden className="size-4" />
        <span>Adena extension not detected</span>
      </div>
    );
  }

  if (phase === "connected" && account) {
    const mismatch = network.kind !== "match";
    return (
      <div className="flex items-center gap-2">
        <Badge tone={mismatch ? "warning" : "neutral"}>
          {mismatch ? <AlertTriangle aria-hidden className="size-3" /> : null}
          {account.chainId || "unknown chain"}
        </Badge>
        <span className="font-mono text-xs text-slate-600 dark:text-slate-300" title={account.address}>
          {shortenAddress(account.address)}
        </span>
        <Button variant="ghost" onClick={disconnect} aria-label="Disconnect wallet">
          <LogOut aria-hidden className="size-4" />
        </Button>
      </div>
    );
  }

  return (
    <div className="flex items-center gap-2">
      {phase === "error" && error ? (
        <span
          className="max-w-56 truncate text-xs text-red-600 dark:text-red-400"
          title={error}
        >
          {rejected ? "Request rejected in Adena" : error}
        </span>
      ) : null}
      <Button variant="secondary" onClick={() => void connect()} disabled={phase === "connecting"}>
        <PlugZap aria-hidden className="size-4" />
        {phase === "connecting" ? "Connecting…" : "Connect Adena"}
      </Button>
    </div>
  );
}
