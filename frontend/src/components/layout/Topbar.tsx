"use client";

import { cn } from "@/lib/utils/cn";
import { Menu, X, ShieldCheck, Wallet, LogOut, RotateCcw } from "lucide-react";
import { useAdenaWallet } from "@/features/wallet/useAdenaWallet";
import { useRole } from "@/features/wallet/RoleProvider";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { shortenAddress } from "@/lib/utils/format";
import { useState } from "react";

interface TopbarProps {
  title: string;
  breadcrumbs?: React.ReactNode;
  actions?: React.ReactNode;
  onMenuClick: () => void;
  isMobileMenuOpen: boolean;
}

export function Topbar({ title, breadcrumbs, actions, onMenuClick, isMobileMenuOpen }: TopbarProps) {
  const wallet = useAdenaWallet();
  const { role, phase } = useRole();

  const isRegulator = role.kind === "regulator";
  const isOrganization = role.kind === "organization";

  return (
    <header className="sticky top-0 z-40 h-14 bg-mr-surface border-b border-mr-border">
      <div className="mx-auto max-w-workspace-content px-4 sm:px-6 h-full flex items-center justify-between">
        {/* Left: Menu button + Title */}
        <div className="flex items-center gap-4">
          <button
            className="lg:hidden p-2 rounded-md text-mr-text-muted hover:text-mr-text hover:bg-mr-surface-subtle transition-colors"
            onClick={onMenuClick}
            aria-label={isMobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={isMobileMenuOpen}
          >
            {isMobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          <div className="flex items-center gap-3">
            <ShieldCheck className="h-6 w-6 text-mr-brand-strong" aria-hidden="true" />
            <h1 className="text-h3 font-semibold text-mr-text">
              {isRegulator ? "Regulator console" : "Workspace"}
            </h1>
          </div>
        </div>

        {/* Center: Breadcrumbs */}
        <div className="flex-1 flex items-center justify-center lg:justify-start px-4">
          {breadcrumbs}
        </div>

        {/* Right: Wallet status, role badge, actions, wallet menu */}
        <div className="flex items-center gap-3">
          {/* Role badge when resolving */}
          {phase === "resolving" && (
            <div className="flex items-center gap-2 text-sm text-mr-text-muted">
              <svg className="animate-spin h-4 w-4 text-mr-brand" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Resolving identity…
            </div>
          )}

          {/* Wallet status for desktop */}
          <div className="hidden sm:flex items-center gap-2">
            {wallet.available && wallet.phase === "connected" && wallet.account && (
              <>
                <Badge
                  tone={wallet.network.kind === "match" ? "success" : "warning"}
                  icon={wallet.network.kind === "match"
                    ? <span className="h-3 w-3">✓</span>
                    : <span className="h-3 w-3">⚠</span>}
                >
                  {wallet.network.kind === "match" ? "onyx-1" : "Wrong network"}
                </Badge>
                <span className="font-mono text-xs text-mr-text-muted hidden lg:inline">
                  {wallet.account.address.slice(0, 6)}…{wallet.account.address.slice(-4)}
                </span>
              </>
            )}
          </div>

          {/* Custom actions */}
          {actions}

          {/* Wallet button / menu for desktop */}
          <WalletMenu />
        </div>
      </div>
    </header>
  );
}

function WalletMenu() {
  const wallet = useAdenaWallet();
  const [menuOpen, setMenuOpen] = useState(false);

  if (!wallet.available) {
    return (
      <div className="flex items-center gap-2 text-xs text-mr-text-muted">
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2-2H6z" />
        </svg>
        <span>Adena not detected</span>
      </div>
    );
  }

  if (wallet.phase !== "connected" || !wallet.account) {
    return (
      <Button variant="secondary" onClick={() => void wallet.connect()}>
        {wallet.phase === "connecting" ? "Connecting…" : "Connect Adena"}
      </Button>
    );
  }

  const mismatch = wallet.network.kind !== "match";

  return (
    <div className="relative">
      <button
        onClick={() => setMenuOpen(!menuOpen)}
        className="flex items-center gap-2 p-1.5 rounded-lg hover:bg-mr-surface-subtle transition-colors"
        aria-label="Wallet menu"
        aria-expanded={menuOpen}
      >
        <Badge tone={mismatch ? "warning" : "neutral"} className="hidden sm:inline-flex">
          {mismatch ? <span className="h-3 w-3">⚠</span> : null}
          {wallet.account?.chainId || "unknown chain"}
        </Badge>
        <span className="font-mono text-xs text-mr-text-muted hidden lg:inline">
          {wallet.account.address.slice(0, 6)}…{wallet.account.address.slice(-4)}
        </span>
      </button>

      {/* Dropdown menu */}
      {menuOpen && (
        <>
          <div className="fixed inset-0 z-40" onClick={() => setMenuOpen(false)} aria-hidden="true" />
          <div className="absolute right-0 mt-2 w-56 bg-mr-surface border border-mr-border rounded-lg shadow-lg py-1 z-50">
            <div className="px-3 py-2 border-b border-mr-border">
              <p className="text-xs text-mr-text-muted">Connected as</p>
              <p className="font-mono text-xs text-mr-text truncate">{wallet.account.address}</p>
              <p className="text-xs text-mr-text-muted mt-1">{wallet.account.chainId}</p>
              {wallet.network.kind !== "match" && (
                <Badge tone="warning" className="mt-1 inline-flex">Wrong network: {wallet.network.kind}</Badge>
              )}
            </div>
            <hr className="border-mr-border my-1" />
            <button
              onClick={() => { wallet.disconnect(); setMenuOpen(false); }}
              className="w-full flex items-center gap-2 px-3 py-2 text-sm text-mr-danger hover:bg-mr-danger-soft transition-colors"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
              Disconnect
            </button>
          </div>
        </>
      )}
    </div>
  );
}