"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";
import { Menu, X, ShieldCheck } from "lucide-react";
import { useAdenaWallet } from "@/features/wallet/useAdenaWallet";
import { useRole } from "@/features/wallet/RoleProvider";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { useState } from "react";

export function PublicHeader() {
  const pathname = usePathname();
  const wallet = useAdenaWallet();
  const { role, phase } = useRole();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  const isRegulator = role.kind === "regulator";
  const isOrganization = role.kind === "organization";
  const isResolving = phase === "resolving";

  const navigation = [
    { href: "/verify", label: "Verify a batch" },
    { href: "/recalls", label: "Recall lookup" },
    { href: "/how-it-works", label: "How it works" },
    { href: "/about", label: "About" },
  ];

  return (
    <header className="border-b border-mr-border bg-mr-surface sticky top-0 z-40">
      <div className="mx-auto max-w-public-content px-4 sm:px-6 h-16 flex items-center justify-between">
        <div className="flex items-center gap-8">
          <Link href="/" className="flex items-center gap-2" aria-label="MedRelay home">
            <ShieldCheck className="h-6 w-6 text-mr-brand-strong" aria-hidden="true" />
            <span className="text-h3 font-semibold text-mr-text hidden sm:block">MedRelay</span>
          </Link>

          <nav className="hidden md:flex items-center gap-6" aria-label="Main navigation">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "text-sm font-medium transition-colors",
                  pathname === item.href
                    ? "text-mr-brand-strong"
                    : "text-mr-text-muted hover:text-mr-brand"
                )}
              >
                {item.label}
              </Link>
            ))}
          </nav>
        </div>

        <div className="flex items-center gap-4">
          {/* Wallet status badge */}
          {(wallet.available && wallet.phase === "connected" && wallet.account) && (
            <div className="hidden sm:flex items-center gap-2">
              <Badge
                tone={wallet.network.kind === "match" ? "success" : "warning"}
                icon={wallet.network.kind === "match" ? <span className="h-3 w-3">✓</span> : <span className="h-3 w-3">⚠</span>}
              >
                {wallet.network.kind === "match" ? "onyx-1" : "Wrong network"}
              </Badge>
              {wallet.account && (
                <span className="font-mono text-xs text-mr-text-muted hidden lg:inline">
                  {wallet.account.address.slice(0, 6)}…{wallet.account.address.slice(-4)}
                </span>
              )}
            </div>
          )}

          {/* Role-based workspace link */}
          {(isOrganization || isRegulator) && !isResolving && (
            <Link
              href={isRegulator ? "/regulator" : "/app"}
              className="hidden sm:inline-flex items-center gap-2 text-sm font-medium text-mr-brand hover:underline"
            >
              {isRegulator ? "Open regulator console" : "Open workspace"}
            </Link>
          )}

          {/* Resolving indicator */}
          {isResolving && (
            <div className="flex items-center gap-2 text-sm text-mr-text-muted">
              <svg className="animate-spin h-4 w-4 text-mr-brand" viewBox="0 0 24 24">
                <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
                <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
              </svg>
              Resolving identity…
            </div>
          )}

          {/* Mobile menu button */}
          <button
            className="md:hidden p-2 rounded-md text-mr-text-muted hover:text-mr-text hover:bg-mr-surface-subtle transition-colors"
            onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
            aria-label={mobileMenuOpen ? "Close menu" : "Open menu"}
            aria-expanded={mobileMenuOpen}
          >
            {mobileMenuOpen ? <X className="h-6 w-6" /> : <Menu className="h-6 w-6" />}
          </button>

          {/* Wallet button for desktop */}
          <div className="hidden sm:block">
            <WalletButton />
          </div>
        </div>
      </div>

      {/* Mobile menu */}
      {mobileMenuOpen && (
        <div className="md:hidden border-t border-mr-border py-4">
          <nav className="flex flex-col gap-2">
            {navigation.map((item) => (
              <Link
                key={item.href}
                href={item.href}
                className={cn(
                  "px-3 py-2 rounded-md text-sm font-medium",
                  pathname === item.href
                    ? "bg-mr-brand-soft text-mr-brand-strong"
                    : "text-mr-text-muted hover:bg-mr-surface-subtle hover:text-mr-brand"
                )}
                onClick={() => setMobileMenuOpen(false)}
              >
                {item.label}
              </Link>
            ))}
            <div className="pt-4 border-t border-mr-border">
              <WalletButton />
            </div>
            {(isOrganization || isRegulator) && !isResolving && (
              <Link
                href={isRegulator ? "/regulator" : "/app"}
                className="block px-3 py-2 text-sm font-medium text-mr-brand hover:underline"
                onClick={() => setMobileMenuOpen(false)}
              >
                {isRegulator ? "Open regulator console" : "Open workspace"}
              </Link>
            )}
          </nav>
        </div>
      )}
    </header>
  );
}

function WalletButton() {
  const wallet = useAdenaWallet();

  if (!wallet.available) {
    return (
      <div className="flex items-center gap-2 text-xs text-mr-text-muted">
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2h12a2 2 0 002-2v-6a2 2 0 00-2-2H6z" />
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
    <div className="flex items-center gap-2">
      <Badge tone={mismatch ? "warning" : "neutral"}>
        {mismatch ? <span className="h-3 w-3">⚠</span> : null}
        {wallet.account?.chainId || "unknown chain"}
      </Badge>
      <span className="font-mono text-xs text-mr-text-muted" title={wallet.account.address}>
        {wallet.account.address.slice(0, 6)}…{wallet.account.address.slice(-4)}
      </span>
      <Button variant="ghost" size="sm" onClick={wallet.disconnect} aria-label="Disconnect wallet">
        <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
        </svg>
      </Button>
    </div>
  );
}