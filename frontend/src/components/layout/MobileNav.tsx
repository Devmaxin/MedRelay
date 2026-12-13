"use client";

import { cn } from "@/lib/utils/cn";
import { X, ShieldCheck, LayoutDashboard, Package, Boxes, Truck, RotateCcw, AlertTriangle, FileText, Settings, Building2, ClipboardList } from "lucide-react";
import { useAdenaWallet } from "@/features/wallet/useAdenaWallet";
import { useRole } from "@/features/wallet/RoleProvider";
import { Badge } from "@/components/ui/badge";
import { usePathname } from "next/navigation";
import Link from "next/link";
import { shortenAddress } from "@/lib/utils/format";

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  type: "workspace" | "regulator";
}

const workspaceNavItems = [
  { label: "Overview", href: "/app", icon: <LayoutDashboard className="h-5 w-5" /> },
  { label: "Inventory", href: "/app/inventory", icon: <Package className="h-5 w-5" /> },
  { label: "Transfers", href: "/app/transfers", icon: <RotateCcw className="h-5 w-5" /> },
  { label: "Recalls", href: "/app/recalls", icon: <AlertTriangle className="h-5 w-5" /> },
  { label: "Products", href: "/app/products", icon: <Boxes className="h-5 w-5" />, roles: ["manufacturer"] as const, requiresActive: true },
  { label: "Batches", href: "/app/batches", icon: <Package className="h-5 w-5" />, roles: ["manufacturer"] as const, requiresActive: true },
  { label: "Organization", href: "/app/organization", icon: <Building2 className="h-5 w-5" /> },
];

const regulatorNavItems = [
  { label: "Overview", href: "/regulator", icon: <LayoutDashboard className="h-5 w-5" /> },
  { label: "Organizations", href: "/regulator/organizations", icon: <Building2 className="h-5 w-5" /> },
  { label: "Recalls", href: "/regulator/recalls", icon: <AlertTriangle className="h-5 w-5" /> },
  { label: "Transfers", href: "/regulator/transfers", icon: <RotateCcw className="h-5 w-5" /> },
];

export function MobileNav({ isOpen, onClose, type }: MobileNavProps) {
  const pathname = usePathname();
  const wallet = useAdenaWallet();
  const { role, phase } = useRole();

  if (type === "workspace") {
    if (phase !== "resolved" || role.kind !== "organization") return null;

    const org = role.org;
    const isManufacturer = org.type === "Manufacturer";
    const isActive = org.status === "Active";
    const isPending = org.status === "Pending";
    const isSuspended = org.status === "Suspended";

    const filteredNavItems = workspaceNavItems.filter((item) => {
      if (item.roles && !(item.roles as readonly string[]).includes(org.type.toLowerCase())) return false;
      if (item.requiresActive && !isActive) return false;
      return true;
    });

    return (
      <>
        {isOpen && (
          <div
            className="fixed inset-0 z-40 bg-mr-overlay"
            onClick={onClose}
            aria-hidden="true"
          />
        )}

        <aside
          className={cn(
            "fixed right-0 top-0 z-50 h-full w-[280px] bg-mr-surface border-l border-mr-border",
            "flex flex-col transition-transform duration-200 ease-in-out",
            isOpen ? "translate-x-0" : "translate-x-full"
          )}
          aria-label="Workspace navigation"
        >
          <div className="flex items-center justify-between h-16 px-4 border-b border-mr-border">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-mr-brand-strong" />
              <span className="text-h3 font-semibold">Workspace</span>
            </div>
            <button onClick={onClose} className="p-2 rounded-md text-mr-text-muted hover:text-mr-text hover:bg-mr-surface-subtle" aria-label="Close sidebar">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="p-4 border-b border-mr-border">
            <div className="flex items-start gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-mr-brand-soft flex items-center justify-center">
                <Building2 className="h-6 w-6 text-mr-brand-strong" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium truncate">{role.org.name}</p>
                <p className="text-xs text-mr-text-muted truncate">{role.org.type}</p>
                <div className="flex items-center gap-1.5 mt-1">
                  <Badge tone={role.org.status === "Active" ? "success" : role.org.status === "Pending" ? "warning" : "danger"}>
                    {role.org.status}
                  </Badge>
                </div>
              </div>
            </div>
            <div className="mt-2 text-xs text-mr-text-muted">
              <span className="font-mono truncate">{role.org.wallet}</span>
            </div>
          </div>

          {(role.org.status === "Pending" || role.org.status === "Suspended") && (
            <div className="mx-3 mt-2 p-3 rounded-lg border bg-mr-warning-soft border-mr-warning/20 text-sm text-mr-warning">
              {role.org.status === "Pending"
                ? "Your organization is pending approval. Write actions are disabled."
                : "Your organization is suspended. Write actions are disabled; recall reporting remains available."}
            </div>
          )}

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Workspace navigation">
            {filteredNavItems.map((item) => {
              const isActive = pathname === item.href || (item.href !== "/app" && pathname.startsWith(item.href + "/"));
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

          <div className="p-3 border-t border-mr-border">
            <div className="flex items-center justify-between text-xs text-mr-text-muted mb-2">
              <span>Chain: onyx-1</span>
              <Link href="/" className="text-mr-brand hover:underline">Public site</Link>
            </div>
            <div className="flex items-center gap-2 text-xs text-mr-text-muted">
              <span className="font-mono truncate flex-1">{shortenAddress(wallet.account?.address || "")}</span>
              <button className="ml-auto p-1 rounded hover:bg-mr-surface-subtle" aria-label="Disconnect wallet">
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

  if (type === "regulator") {
    if (phase !== "resolved" || role.kind !== "regulator") return null;

    return (
      <>
        {isOpen && (
          <div
            className="fixed inset-0 z-40 bg-mr-overlay"
            onClick={onClose}
            aria-hidden="true"
          />
        )}

        <aside
          className={cn(
            "fixed right-0 top-0 z-50 h-full w-[280px] bg-mr-surface border-l border-mr-border",
            "flex flex-col transition-transform duration-200 ease-in-out",
            isOpen ? "translate-x-0" : "translate-x-full"
          )}
          aria-label="Regulator console navigation"
        >
          <div className="flex items-center justify-between h-16 px-4 border-b border-mr-border">
            <div className="flex items-center gap-2">
              <ShieldCheck className="h-6 w-6 text-mr-brand-strong" />
              <span className="text-h3 font-semibold">Regulator console</span>
            </div>
            <button onClick={onClose} className="p-2 rounded-md text-mr-text-muted hover:text-mr-text hover:bg-mr-surface-subtle" aria-label="Close sidebar">
              <svg className="h-6 w-6" fill="none" stroke="currentColor" viewBox="0 0 24 24">
                <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M6 18L18 6M6 6l12 12" />
              </svg>
            </button>
          </div>

          <div className="p-4 border-b border-mr-border">
            <div className="flex items-center gap-3">
              <div className="flex-shrink-0 w-10 h-10 rounded-lg bg-mr-brand-soft flex items-center justify-center">
                <ShieldCheck className="h-6 w-6 text-mr-brand-strong" />
              </div>
              <div className="flex-1 min-w-0">
                <p className="text-sm font-medium">Regulator wallet</p>
                <Badge tone="brand">Regulator</Badge>
              </div>
            </div>
            <div className="mt-2 text-xs text-mr-text-muted">Regulator wallet</div>
          </div>

          <nav className="flex-1 p-3 space-y-1 overflow-y-auto" aria-label="Regulator console navigation">
            {regulatorNavItems.map((item) => {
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

          <div className="p-3 border-t border-mr-border">
            <div className="flex items-center justify-between text-xs text-mr-text-muted mb-2">
              <span>Chain: onyx-1</span>
              <Link href="/" className="text-mr-brand hover:underline">Public site</Link>
            </div>
            <div className="flex items-center gap-2 text-xs text-mr-text-muted">
              <span className="font-mono truncate flex-1">Regulator wallet</span>
              <button className="ml-auto p-1 rounded hover:bg-mr-surface-subtle" aria-label="Disconnect wallet">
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

  return null;
}