"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  ArrowUpRight,
  ChevronsLeft,
  ChevronsRight,
  ShieldCheck,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useAdenaWallet } from "@/features/wallet/useAdenaWallet";
import { useRole } from "@/features/wallet/RoleProvider";
import { getGnoConfig } from "@/lib/config/env";
import { shortenAddress } from "@/lib/utils/format";
import { LogoMark } from "./Logo";
import {
  filterWorkspaceNav,
  groupNav,
  isNavActive,
  regulatorNav,
  workspaceNav,
  type AppNavItem,
} from "./app-nav";

export type AppShellVariant = "workspace" | "regulator";

export interface AppSidebarProps {
  variant: AppShellVariant;
  collapsed: boolean;
  onToggleCollapsed: () => void;
  onNavigate?: () => void;
}

export function AppSidebar({ variant, collapsed, onToggleCollapsed, onNavigate }: AppSidebarProps) {
  const pathname = usePathname();
  const wallet = useAdenaWallet();
  const { role, phase } = useRole();

  if (phase !== "resolved") return null;

  const isWorkspace = variant === "workspace";
  const org = isWorkspace && role.kind === "organization" ? role.org : null;
  if (isWorkspace && !org) return null;

  const items = org ? filterWorkspaceNav(org) : regulatorNav;
  const groups = groupNav(items);
  const config = getGnoConfig();
  const status = org?.status;

  return (
    <aside
      aria-label={isWorkspace ? "Workspace navigation" : "Regulator console navigation"}
      className={cn(
        "fixed inset-y-0 left-0 z-30 hidden flex-col border-r border-mr-border bg-mr-surface lg:flex",
        "transition-[width] duration-[var(--mr-dur-page)] ease-[var(--mr-ease-out)]",
        collapsed ? "w-[76px]" : "w-[264px]"
      )}
    >
      <div
        className={cn(
          "flex h-[60px] flex-none items-center border-b border-mr-border",
          collapsed ? "justify-center px-2" : "justify-between px-4"
        )}
      >
        <Link
          href={isWorkspace ? "/app" : "/regulator"}
          onClick={onNavigate}
          className="inline-flex items-center gap-2.5 rounded-md"
          aria-label={isWorkspace ? "Workspace home" : "Regulator console home"}
        >
          <LogoMark className="h-8 w-8" />
          {!collapsed && (
            <span className="font-display text-[16px] font-semibold tracking-[-0.03em] text-mr-text">
              {isWorkspace ? "Workspace" : "Regulator"}
            </span>
          )}
        </Link>
        {!collapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label="Collapse sidebar"
            title="Collapse sidebar"
            className="inline-flex h-7 w-7 items-center justify-center rounded-md text-mr-text-subtle transition-colors hover:bg-mr-surface-subtle hover:text-mr-text"
          >
            <ChevronsLeft className="h-4 w-4" aria-hidden="true" />
          </button>
        )}
      </div>

      {collapsed && (
        <button
          type="button"
          onClick={onToggleCollapsed}
          aria-label="Expand sidebar"
          title="Expand sidebar"
          className="mx-auto mt-2 inline-flex h-8 w-8 items-center justify-center rounded-md text-mr-text-subtle transition-colors hover:bg-mr-surface-subtle hover:text-mr-text"
        >
          <ChevronsRight className="h-4 w-4" aria-hidden="true" />
        </button>
      )}

      {/* Identity */}
      {collapsed ? (
        <div className="mt-3 flex justify-center">
          <span
            className={cn(
              "flex h-9 w-9 items-center justify-center rounded-lg text-[13px] font-semibold",
              isWorkspace ? "bg-mr-brand-soft text-mr-brand-ink" : "bg-mr-surface-subtle text-mr-text"
            )}
            title={org ? org.name : "Regulator wallet"}
          >
            {org ? org.name.slice(0, 1).toUpperCase() : <ShieldCheck className="h-4 w-4" aria-hidden="true" />}
          </span>
        </div>
      ) : (
        <div className="mx-3 mt-3 rounded-lg border border-mr-border bg-mr-canvas/60 p-3">
          <div className="flex items-center gap-2.5">
            <span
              className={cn(
                "flex h-8 w-8 flex-none items-center justify-center rounded-lg text-[13px] font-semibold",
                isWorkspace ? "bg-mr-brand-soft text-mr-brand-ink" : "bg-mr-surface-subtle text-mr-text"
              )}
              aria-hidden="true"
            >
              {org ? org.name.slice(0, 1).toUpperCase() : <ShieldCheck className="h-4 w-4" />}
            </span>
            <div className="min-w-0">
              <p className="truncate text-[13px] font-medium text-mr-text">
                {org ? org.name : "Regulator wallet"}
              </p>
              <p className="mt-0.5 flex items-center gap-1.5 truncate text-[12px] text-mr-text-muted">
                {org ? (
                  <>
                    <span>{org.type}</span>
                    <span
                      className={cn(
                        "h-1.5 w-1.5 rounded-full",
                        status === "Active"
                          ? "bg-mr-success"
                          : status === "Pending"
                            ? "bg-mr-warning"
                            : "bg-mr-danger"
                      )}
                      aria-hidden="true"
                    />
                    <span>{status}</span>
                  </>
                ) : (
                  "Full oversight access"
                )}
              </p>
            </div>
          </div>
          <p
            className="mt-2.5 truncate font-mono text-[11px] text-mr-text-subtle"
            title={org?.wallet ?? wallet.account?.address ?? undefined}
          >
            {shortenAddress(org?.wallet ?? wallet.account?.address ?? "")}
          </p>
        </div>
      )}

      {!collapsed && (status === "Pending" || status === "Suspended") && (
        <p className="mx-3 mt-2 rounded-md bg-mr-warning-soft px-2.5 py-2 text-[12px] leading-relaxed text-mr-warning">
          {status === "Pending"
            ? "Pending approval. Write actions are disabled."
            : "Suspended. Write actions are disabled; recall reporting stays available."}
        </p>
      )}

      {/* Navigation */}
      <nav className="mt-3 flex-1 overflow-y-auto px-2 pb-4">
        {groups.map((group, groupIndex) => (
          <div key={group.group} className={cn(groupIndex > 0 && "mt-4")}>
            {groupIndex > 0 && <div className="mx-2 mb-3 border-t border-mr-border" aria-hidden="true" />}
            {!collapsed && (
              <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-mr-text-subtle">
                {group.group}
              </p>
            )}
            <ul className="space-y-0.5">
              {group.items.map((item) => (
                <li key={item.href}>
                  <NavLink
                    item={item}
                    active={isNavActive(item, pathname)}
                    collapsed={collapsed}
                    onNavigate={onNavigate}
                  />
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>

      {/* Footer */}
      <div className={cn("flex-none border-t border-mr-border p-3", collapsed && "px-2")}>
        {collapsed ? (
          <Link
            href="/"
            title="Public site"
            aria-label="Public site"
            className="mx-auto flex h-8 w-8 items-center justify-center rounded-md text-mr-text-subtle hover:bg-mr-surface-subtle hover:text-mr-text"
          >
            <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
          </Link>
        ) : (
          <div className="space-y-2.5">
            <div className="flex items-center justify-between gap-2 px-1">
              <span className="inline-flex items-center gap-1.5 text-[11px] text-mr-text-subtle">
                <span className="h-1.5 w-1.5 rounded-full bg-mr-success" aria-hidden="true" />
                <span className="font-mono">{config.chainId}</span>
              </span>
              <span className="text-[11px] text-mr-text-subtle">Gno testnet</span>
            </div>
            <Link
              href="/"
              onClick={onNavigate}
              className="flex items-center justify-between rounded-md px-2 py-1.5 text-[12px] font-medium text-mr-text-muted transition-colors hover:bg-mr-surface-subtle hover:text-mr-text"
            >
              Public site
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        )}
      </div>
    </aside>
  );
}

function NavLink({
  item,
  active,
  collapsed,
  onNavigate,
}: {
  item: AppNavItem;
  active: boolean;
  collapsed: boolean;
  onNavigate?: () => void;
}) {
  const Icon = item.icon;

  return (
    <Link
      href={item.href}
      onClick={onNavigate}
      aria-current={active ? "page" : undefined}
      aria-label={collapsed ? item.label : undefined}
      title={collapsed ? item.label : undefined}
      className={cn(
        "group relative flex items-center rounded-md text-[13px] font-medium transition-colors duration-[var(--mr-dur-micro)]",
        collapsed ? "mx-auto h-10 w-10 justify-center" : "gap-2.5 px-2.5 py-2",
        active
          ? "bg-mr-surface-subtle text-mr-text"
          : "text-mr-text-muted hover:bg-mr-surface-subtle/60 hover:text-mr-text"
      )}
    >
      {active && (
        <span
          className="absolute left-0 top-1/2 h-4 w-[2px] -translate-y-1/2 rounded-full bg-mr-text"
          aria-hidden="true"
        />
      )}
      <Icon className="h-[18px] w-[18px] flex-none" aria-hidden="true" />
      {!collapsed && <span className="truncate">{item.label}</span>}
    </Link>
  );
}

/** Shared identity block for the mobile drawer. */
export function SidebarIdentity({ variant }: { variant: AppShellVariant }) {
  const wallet = useAdenaWallet();
  const { role, phase } = useRole();
  if (phase !== "resolved") return null;

  const org = variant === "workspace" && role.kind === "organization" ? role.org : null;
  const address = org?.wallet ?? wallet.account?.address ?? "";

  return (
    <div className="rounded-lg border border-mr-border bg-mr-canvas/60 p-3">
      <div className="flex items-center gap-2.5">
        <span
          className={cn(
            "flex h-9 w-9 flex-none items-center justify-center rounded-lg text-[13px] font-semibold",
            org ? "bg-mr-brand-soft text-mr-brand-ink" : "bg-mr-surface-subtle text-mr-text"
          )}
          aria-hidden="true"
        >
          {org ? org.name.slice(0, 1).toUpperCase() : <ShieldCheck className="h-4 w-4" />}
        </span>
        <div className="min-w-0">
          <p className="truncate text-[13.5px] font-medium text-mr-text">
            {org ? org.name : "Regulator wallet"}
          </p>
          <p className="mt-0.5 text-[12px] text-mr-text-muted">
            {org ? `${org.type} · ${org.status}` : "Full oversight access"}
          </p>
        </div>
      </div>
      <p className="mt-2.5 truncate font-mono text-[11px] text-mr-text-subtle" title={address}>
        {shortenAddress(address)}
      </p>
    </div>
  );
}
