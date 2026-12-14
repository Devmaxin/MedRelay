"use client";

import { useEffect, useRef, useState } from "react";
import Link from "next/link";
import {
  AlertTriangle,
  Check,
  ChevronDown,
  Copy,
  LogOut,
  ShieldCheck,
  Wallet,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useAdenaWallet } from "@/features/wallet/useAdenaWallet";
import { useRole } from "@/features/wallet/RoleProvider";
import { shortenAddress } from "@/lib/utils/format";

type Tone = "ok" | "warn" | "bad" | "idle";

function dotClass(tone: Tone) {
  switch (tone) {
    case "ok":
      return "bg-mr-success";
    case "warn":
      return "bg-mr-warning";
    case "bad":
      return "bg-mr-danger";
    default:
      return "bg-mr-text-subtle";
  }
}

function roleLabel(
  role: ReturnType<typeof useRole>["role"],
  phase: ReturnType<typeof useRole>["phase"]
): { label: string; tone: Tone; detail?: string } {
  if (phase === "resolving") return { label: "Resolving identity", tone: "idle" };
  switch (role.kind) {
    case "regulator":
      return { label: "Regulator", tone: "ok", detail: "Full oversight access" };
    case "organization":
      return {
        label: role.org.name,
        tone: role.org.status === "Active" ? "ok" : role.org.status === "Pending" ? "warn" : "bad",
        detail: `${role.org.type} · ${role.org.status}`,
      };
    case "unknown":
      return { label: "Unrecognized wallet", tone: "warn", detail: "No organization is bound to this address" };
    case "unavailable":
      return { label: "Identity unavailable", tone: "bad", detail: role.reason };
    case "disconnected":
      return { label: "Not connected", tone: "idle" };
    default:
      return { label: "Resolving identity", tone: "idle" };
  }
}

export function WalletStatus({ className }: { className?: string }) {
  const wallet = useAdenaWallet();
  const { role, phase } = useRole();
  const [open, setOpen] = useState(false);
  const [copied, setCopied] = useState(false);
  const panelRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [open]);

  useEffect(() => {
    if (!copied) return;
    const timer = setTimeout(() => setCopied(false), 1600);
    return () => clearTimeout(timer);
  }, [copied]);

  async function copyAddress(address: string) {
    try {
      await navigator.clipboard.writeText(address);
      setCopied(true);
    } catch {
      /* clipboard may be blocked; the address is still visible */
    }
  }

  if (!wallet.available) {
    return (
      <a
        href="https://adena.app"
        target="_blank"
        rel="noopener noreferrer"
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-md border border-mr-border px-3 text-[13px] font-medium text-mr-text-muted",
          "transition-colors duration-[var(--mr-dur-micro)] hover:border-mr-border-strong hover:text-mr-text",
          className
        )}
      >
        <Wallet className="h-4 w-4" aria-hidden="true" />
        <span className="hidden sm:inline">Install Adena</span>
        <span className="sm:hidden">Wallet</span>
      </a>
    );
  }

  if (wallet.phase !== "connected" || !wallet.account) {
    return (
      <button
        type="button"
        onClick={() => void wallet.connect()}
        disabled={wallet.phase === "connecting"}
        className={cn(
          "inline-flex h-9 items-center gap-2 rounded-md bg-mr-text px-3.5 text-[13px] font-medium text-mr-text-inverse",
          "transition-opacity duration-[var(--mr-dur-micro)] hover:opacity-90 disabled:opacity-60",
          className
        )}
      >
        <Wallet className="h-4 w-4" aria-hidden="true" />
        {wallet.phase === "connecting" ? "Connecting…" : "Connect wallet"}
      </button>
    );
  }

  const identity = roleLabel(role, phase);
  const mismatch = wallet.network.kind !== "match";
  const tone: Tone = mismatch ? "warn" : identity.tone;
  const address = wallet.account.address;
  const workspaceHref =
    role.kind === "regulator" ? "/regulator" : role.kind === "organization" ? "/app" : null;

  return (
    <div className={cn("relative", className)} ref={panelRef}>
      <button
        type="button"
        onClick={() => setOpen((value) => !value)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className={cn(
          "inline-flex h-9 items-center gap-2.5 rounded-md border border-mr-border bg-mr-surface px-2.5",
          "text-[13px] transition-colors duration-[var(--mr-dur-micro)] hover:border-mr-border-strong",
          open && "border-mr-border-strong"
        )}
      >
        <span className={cn("h-2 w-2 rounded-full", dotClass(tone))} aria-hidden="true" />
        <span className="font-mono text-[12.5px] text-mr-text">{shortenAddress(address)}</span>
        <ChevronDown
          className={cn(
            "h-3.5 w-3.5 text-mr-text-subtle transition-transform duration-[var(--mr-dur-micro)]",
            open && "rotate-180"
          )}
          aria-hidden="true"
        />
      </button>

      {open && (
        <>
          <div
            className="fixed inset-0 z-40"
            onClick={() => setOpen(false)}
            aria-hidden="true"
          />
          <div
            role="dialog"
            aria-label="Wallet connection"
            className="absolute right-0 z-50 mt-2 w-[320px] max-w-[calc(100vw-2rem)] overflow-hidden rounded-xl border border-mr-border bg-mr-surface shadow-[var(--shadow-popover)] animate-fade-in"
          >
            <div className="flex items-start gap-3 border-b border-mr-border p-4">
              <span
                className={cn(
                  "mt-1 flex h-8 w-8 flex-none items-center justify-center rounded-full",
                  role.kind === "regulator" ? "bg-mr-brand-soft text-mr-brand-text" : "bg-mr-surface-subtle text-mr-text-muted"
                )}
                aria-hidden="true"
              >
                {role.kind === "regulator" ? (
                  <ShieldCheck className="h-4 w-4" />
                ) : (
                  <Wallet className="h-4 w-4" />
                )}
              </span>
              <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium text-mr-text">{identity.label}</p>
                {identity.detail && (
                  <p className="mt-0.5 text-xs text-mr-text-muted">{identity.detail}</p>
                )}
              </div>
            </div>

            <dl className="space-y-2.5 p-4 text-[13px]">
              <div className="flex items-start justify-between gap-3">
                <dt className="text-mr-text-muted">Address</dt>
                <dd className="flex items-center gap-1.5">
                  <span className="font-mono text-[12px] text-mr-text" title={address}>
                    {shortenAddress(address)}
                  </span>
                  <button
                    type="button"
                    onClick={() => void copyAddress(address)}
                    className="rounded p-1 text-mr-text-subtle hover:bg-mr-surface-subtle hover:text-mr-text"
                    aria-label="Copy wallet address"
                  >
                    {copied ? <Check className="h-3.5 w-3.5" /> : <Copy className="h-3.5 w-3.5" />}
                  </button>
                </dd>
              </div>
              <div className="flex items-center justify-between gap-3">
                <dt className="text-mr-text-muted">Network</dt>
                <dd className="flex items-center gap-1.5">
                  {mismatch && <AlertTriangle className="h-3.5 w-3.5 text-mr-warning" aria-hidden="true" />}
                  <span className={mismatch ? "text-mr-warning" : "text-mr-text"}>
                    {mismatch ? `Wrong chain · ${wallet.account.chainId}` : wallet.account.chainId}
                  </span>
                </dd>
              </div>
              {mismatch && (
                <p className="rounded-md bg-mr-warning-soft px-2.5 py-2 text-[12px] leading-relaxed text-mr-warning">
                  Reads still work. Switch Adena to the configured chain before submitting a write.
                </p>
              )}
            </dl>

            <div className="flex items-center gap-2 border-t border-mr-border p-3">
              {workspaceHref && (
                <Link
                  href={workspaceHref}
                  onClick={() => setOpen(false)}
                  className="inline-flex h-8 flex-1 items-center justify-center rounded-md bg-mr-text px-3 text-xs font-medium text-mr-text-inverse hover:opacity-90"
                >
                  {role.kind === "regulator" ? "Regulator console" : "Open workspace"}
                </Link>
              )}
              <button
                type="button"
                onClick={() => {
                  wallet.disconnect();
                  setOpen(false);
                }}
                className={cn(
                  "inline-flex h-8 items-center justify-center gap-1.5 rounded-md px-3 text-xs font-medium",
                  "text-mr-danger hover:bg-mr-danger-soft",
                  workspaceHref ? "flex-none" : "flex-1"
                )}
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                Disconnect
              </button>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
