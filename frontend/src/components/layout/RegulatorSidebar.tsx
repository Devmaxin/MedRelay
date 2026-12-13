"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { cn } from "@/lib/utils/cn";
import {
  LayoutDashboard,
  Building2,
  AlertTriangle,
  RotateCcw,
  ShieldCheck,
  LogOut,
  Wallet,
  ChevronRight,
} from "lucide-react";
import { useAdenaWallet } from "@/features/wallet/useAdenaWallet";
import { useRole } from "@/features/wallet/RoleProvider";
import { Badge } from "@/components/ui/badge";
import { shortenAddress } from "@/lib/utils/format";

const navItems = [
  { label: "Overview", href: "/regulator", icon: <LayoutDashboard className="h-5 w-5" /> },
  { label: "Organizations", href: "/regulator/organizations", icon: <Building2 className="h-5 w-5" /> },
  { label: "Recalls", href: "/regulator/recalls", icon: <AlertTriangle className="h-5 w-5" /> },
  { label: "Transfers", href: "/regulator/transfers", icon: <RotateCcw className="h-5 w-5" /> },
];

export function RegulatorSidebar({ isOpen, onClose }: { isOpen: boolean; onClose: () => void }) {
  const pathname = usePathname();
  const wallet = useAdenaWallet();
  const { role, phase } = useRole();

  if (phase !== "resolved" || role.kind !== "regulator") {
    return null;
  }

  return (
    <>
      {/* Overlay for mobile */}
      {isOpen && (
        <div
          className="fixed inset-0 z-40 bg-mr-overlay lg:hidden"
          onClick={onClose}
          aria-hidden="true"
        />
      )}

      {/* Sidebar */}
      <aside
        className={cn(
          "fixed left-0 top-0 z-50 h-full w-[248px] bg-mr-surface border-r border-mr-border",
          "flex flex-col transition-transform duration-200 ease-in-out",
          "lg:translate-x-0",
          isOpen ? "translate-x-0" : "-translate-x-full"
        )}
        aria-label="Regulator console navigation"
      >
        {/* Header */}
        <div className="flex items-center justify-between h-16 px-4 border-b border-mr-border">
          <div className="flex items-center gap-2">
            <ShieldCheck className="h-6 w-6 text-mr-brand-strong" aria-hidden="true" />
            <span className="text-h3 font-semibold text-mr-text">Regulator console</span>
            <Badge tone="brand" className="ml-2">Regulator</Badge>
          </div>
          <button
            className="lg:hidden p-2 rounded-md text-mr-text-muted hover:text-mr-text hover:bg-mr-surface-subtle transition-colors"
            onClick={onClose}
            aria-label="Close sidebar"
          >
            <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>

        {/* Regulator identity card */}
        <div className="p-4 border-b border-mr-border">
          <div className="flex items-center gap-3">
            <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-mr-brand-soft flex items-center justify-center">
              <ShieldCheck className="h-6 w-6 text-mr-brand-strong" />
            </div>
            <div className="flex-1 min-w-0">
              <p className="text-sm font-medium text-mr-text">Regulator wallet</p>
              <div className="mt-1 flex items-center gap-1.5">
                <Badge tone="brand">Regulator</Badge>
              </div>
            </div>
          </div>
          <div className="mt-2 flex items-center gap-2 text-xs">
            <Wallet className="h-3 w-3 text-mr-text-muted" />
            <span className="font-mono text-mr-text-muted truncate">Regulator address</span>
          </div>
        </div>

        {/* Role conflict banner */}
        {/* This would be shown if the regulator wallet is also bound to an organization */}

        {/* Navigation */}
        <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Regulator console navigation">
          {[
            { label: "Overview", href: "/regulator", icon: <LayoutDashboard className="h-5 w-5" /> },
            { label: "Organizations", href: "/regulator/organizations", icon: <Building2 className="h-5 w-5" /> },
            { label: "Recalls", href: "/regulator/recalls", icon: <AlertTriangle className="h-5 w-5" /> },
            { label: "Transfers", href: "/regulator/transfers", icon: <RotateCcw className="h-5 w-5" /> },
          ].map((item) => {
            const isActive = pathname === item.href || (item.href !== "/regulator" && pathname.startsWith(item.href + "/"));
            return (
              <Link
                key={item.href}
                href={item.href}
                onClick={onClose}
                className={cn(
                  "flex items-center gap-3 px-3 py-2.5 rounded-lg text-sm font-medium transition-colors",
                  isActive
                    ? "bg-mr-brand-soft text-mr-brand-strong"
                    : "text-mr-text-muted hover:bg-mr-surface-subtle hover:text-mr-brand"
                )}
                aria-current={isActive ? "page" : undefined}
              >
                <span className="flex-shrink-0 h-5 w-5" aria-hidden="true">{item.icon}</span>
                <span className="font-medium truncate">{item.label}</span>
              </Link>
            );
          })}
        </nav>

        {/* Footer */}
        <div className="p-3 border-t border-mr-border">
          <div className="flex items-center justify-between text-xs text-mr-text-muted mb-2">
            <span>Chain: onyx-1</span>
            <Link href="/" className="text-mr-brand hover:underline">Public site</Link>
          </div>
          <div className="flex items-center gap-2 text-xs text-mr-text-muted">
            <Wallet className="h-3 w-3" />
            <span className="font-mono truncate flex-1">Regulator wallet</span>
            <button
              onClick={wallet.disconnect}
              className="ml-auto p-1 rounded hover:bg-mr-surface-subtle transition-colors"
              aria-label="Disconnect wallet"
            >
              <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M17 16l4-4m0 0l-4-4m4 4H7m6 4v1a3 3 0 01-3 3H6a3 3 0 01-3-3V7a3 3 0 013-3h4a3 3 0 013 3v1" />
              </svg>
            </button>
          </div>
        </div>
      </aside>
    </>
  );
}