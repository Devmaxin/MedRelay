"use client";

import { useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useAdenaWallet } from "@/features/wallet/useAdenaWallet";
import { useRole, type RolePhase } from "@/features/wallet/RoleProvider";
import type { WalletContextValue } from "@/features/wallet/AdenaWalletProvider";
import type { WalletRole } from "@/features/wallet/role";
import { WorkspaceSidebar } from "@/components/layout/WorkspaceSidebar";
import { MobileNav } from "@/components/layout/MobileNav";
import { Topbar } from "@/components/layout/Topbar";
import { WorkspaceBreadcrumbs } from "@/components/layout/Breadcrumbs";
import { useSidebarCollapsed } from "@/hooks/useSidebarCollapsed";
import { cn } from "@/lib/utils/cn";

export default function WorkspaceLayout({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const wallet = useAdenaWallet();
  const { role, phase, refresh } = useRole();
  const [collapsed, setCollapsed] = useSidebarCollapsed();
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false);

  function toggleCollapsed() {
    setCollapsed(!collapsed);
  }

  const isActiveOrganization =
    phase === "resolved" && role.kind === "organization" && role.status === "Active";

  if (!isActiveOrganization) {
    return (
      <WorkspaceGate
        wallet={wallet}
        role={role}
        phase={phase}
        onRetry={() => void refresh()}
      />
    );
  }

  return (
    <div className="min-h-dvh bg-mr-canvas">
      <WorkspaceSidebar collapsed={collapsed} onToggleCollapsed={toggleCollapsed} />
      <MobileNav isOpen={mobileMenuOpen} onClose={() => setMobileMenuOpen(false)} type="workspace" />
      <div
        className={cn(
          "flex min-h-dvh flex-col transition-[padding] duration-[var(--mr-dur-page)] ease-[var(--mr-ease-out)]",
          collapsed ? "lg:pl-[76px]" : "lg:pl-[264px]"
        )}
      >
        <Topbar
          title="Workspace"
          breadcrumbs={<WorkspaceBreadcrumbs currentPath={pathname} />}
          onMenuClick={() => setMobileMenuOpen((open) => !open)}
          isMobileMenuOpen={mobileMenuOpen}
          collapsed={collapsed}
          onToggleCollapsed={toggleCollapsed}
        />
        <main id="main-content" className="flex-1">
          <div className="container-workspace-content py-7 sm:py-9">{children}</div>
        </main>
      </div>
    </div>
  );
}

function GateShell({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-mr-canvas flex items-center justify-center px-4 py-12">
      <div className="w-full max-w-md text-center">{children}</div>
    </div>
  );
}

function GateIcon({ tone = "neutral", children }: { tone?: "neutral" | "warning" | "brand"; children: React.ReactNode }) {
  const toneClass =
    tone === "warning"
      ? "bg-mr-warning-soft text-mr-warning"
      : tone === "brand"
        ? "bg-mr-brand-soft text-mr-brand-text"
        : "bg-mr-surface-subtle text-mr-text-muted";
  return (
    <div className={`w-16 h-16 rounded-full flex items-center justify-center mx-auto mb-5 ${toneClass}`}>
      {children}
    </div>
  );
}

function WorkspaceGate({
  wallet,
  role,
  phase,
  onRetry,
}: {
  wallet: WalletContextValue;
  role: WalletRole;
  phase: RolePhase;
  onRetry: () => void;
}) {
  if (phase === "resolving") {
    return (
      <GateShell>
        <div className="inline-flex items-center gap-3">
          <svg className="animate-spin h-8 w-8 text-mr-brand" viewBox="0 0 24 24" aria-hidden="true">
            <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4" fill="none" />
            <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4z" />
          </svg>
          <span className="text-h2 text-mr-text">Resolving identity…</span>
        </div>
        <p className="text-body text-mr-text-muted mt-3">
          Please wait while we verify your wallet against the organization registry.
        </p>
      </GateShell>
    );
  }

  if (phase === "unavailable" || role.kind === "unavailable") {
    return (
      <GateShell>
        <GateIcon tone="warning">
          <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77-1.333.192 3 1.732 3z" />
          </svg>
        </GateIcon>
        <h1 className="text-h1 text-mr-text">Unable to verify your access</h1>
        <p className="text-body text-mr-text-muted mt-3">
          The organization registry could not be read from the realm. This is a temporary
          service problem, not a decision about your wallet. Access is not granted until
          identity can be verified.
        </p>
        <button
          type="button"
          onClick={onRetry}
          className="mt-5 px-5 py-2.5 bg-mr-brand-strong text-white rounded-md hover:bg-mr-brand-hover"
        >
          Try again
        </button>
      </GateShell>
    );
  }

  if (!wallet.available) {
    return (
      <GateShell>
        <GateIcon>
          <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 15v2m-6 4h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2 2v6a2 2 0 002 2h12a2 2 0 002-2v-6a2 2 0 00-2-2H6a2 2 0 00-2-2v6a2 2 0 002 2h12a2 2 0 002-2v-6a2 2 0 00-2-2H6z" />
          </svg>
        </GateIcon>
        <h1 className="text-h1 text-mr-text">Adena extension not detected</h1>
        <p className="text-body text-mr-text-muted mt-3">
          The organization workspace requires an Adena wallet. Install the extension, then
          return to this page.
        </p>
        <a
          href="https://adena.app"
          target="_blank"
          rel="noopener noreferrer"
          className="mt-5 inline-flex items-center gap-2 px-5 py-2.5 bg-mr-brand-strong text-white rounded-md hover:bg-mr-brand-hover"
        >
          Install Adena
        </a>
      </GateShell>
    );
  }

  if (!wallet.account || role.kind === "disconnected") {
    return (
      <GateShell>
        <GateIcon>
          <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 9V7a5 5 0 00-10 0v2m-2 0h14a2 2 0 012 2v8a2 2 0 01-2 2H5a2 2 0 01-2-2v-8a2 2 0 012-2z" />
          </svg>
        </GateIcon>
        <h1 className="text-h1 text-mr-text">Connect your wallet</h1>
        <p className="text-body text-mr-text-muted mt-3">
          Connect your Adena wallet to access your organization workspace.
        </p>
        <button
          type="button"
          onClick={() => void wallet.connect()}
          className="mt-5 px-5 py-2.5 bg-mr-brand-strong text-white rounded-md hover:bg-mr-brand-hover"
        >
          Connect Adena
        </button>
        {wallet.rejected && (
          <p className="text-small text-mr-danger mt-3">The connection request was rejected.</p>
        )}
        {wallet.error && !wallet.rejected && (
          <p className="text-small text-mr-danger mt-3">{wallet.error}</p>
        )}
      </GateShell>
    );
  }

  if (role.kind === "organization") {
    if (role.status === "Pending") {
      return (
        <GateShell>
          <GateIcon tone="warning">
            <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 8v4l3 3m6-3a9 9 0 11-18 0 9 9 0 0118 0z" />
            </svg>
          </GateIcon>
          <h1 className="text-h1 text-mr-text">Approval pending</h1>
          <p className="text-body text-mr-text-muted mt-3">
            <span className="font-medium text-mr-text">{role.org.name}</span> is registered
            but has not been approved by the regulator yet. The workspace opens once the
            organization becomes active.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link href="/" className="px-4 py-2 border border-mr-border rounded-md hover:bg-mr-surface-subtle">Public site</Link>
            <button type="button" onClick={() => wallet.disconnect()} className="px-4 py-2 border border-mr-border rounded-md hover:bg-mr-surface-subtle">Disconnect</button>
          </div>
        </GateShell>
      );
    }

    if (role.status === "Suspended") {
      return (
        <GateShell>
          <GateIcon tone="warning">
            <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M18.364 18.364A9 9 0 005.636 5.636m12.728 12.728A9 9 0 015.636 5.636m12.728 12.728L5.636 5.636" />
            </svg>
          </GateIcon>
          <h1 className="text-h1 text-mr-text">Organization suspended</h1>
          <p className="text-body text-mr-text-muted mt-3">
            <span className="font-medium text-mr-text">{role.org.name}</span> is suspended by
            the regulator. Workspace access is withheld while the suspension is in effect.
          </p>
          <div className="mt-5 flex justify-center gap-3">
            <Link href="/" className="px-4 py-2 border border-mr-border rounded-md hover:bg-mr-surface-subtle">Public site</Link>
            <button type="button" onClick={() => wallet.disconnect()} className="px-4 py-2 border border-mr-border rounded-md hover:bg-mr-surface-subtle">Disconnect</button>
          </div>
        </GateShell>
      );
    }

    return null;
  }

  if (role.kind === "regulator") {
    return (
      <GateShell>
        <GateIcon tone="brand">
          <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-5.918 5.918" />
          </svg>
        </GateIcon>
        <h1 className="text-h1 text-mr-text">Regulator wallet detected</h1>
        <p className="text-body text-mr-text-muted mt-3">
          This wallet belongs to the regulator. Use the regulator console for oversight
          actions.
        </p>
        <Link href="/regulator" className="mt-5 inline-block px-5 py-2.5 bg-mr-brand-strong text-white rounded-md hover:bg-mr-brand-hover">
          Open regulator console
        </Link>
      </GateShell>
    );
  }

  // role.kind === "unknown"
  return (
    <GateShell>
      <GateIcon tone="warning">
        <svg className="h-8 w-8" fill="none" stroke="currentColor" viewBox="0 0 24 24" aria-hidden="true">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77-1.333.192 3 1.732 3z" />
        </svg>
      </GateIcon>
      <h1 className="text-h1 text-mr-text">Wallet not registered</h1>
      <p className="text-body text-mr-text-muted mt-3">
        This wallet is not bound to any organization on MedRelay. Ask the regulator to
        register your organization first.
      </p>
      <div className="mt-5 flex justify-center gap-3">
        <Link href="/" className="px-4 py-2 border border-mr-border rounded-md hover:bg-mr-surface-subtle">Public site</Link>
        <button type="button" onClick={() => wallet.disconnect()} className="px-4 py-2 border border-mr-border rounded-md hover:bg-mr-surface-subtle">Disconnect</button>
      </div>
    </GateShell>
  );
}
