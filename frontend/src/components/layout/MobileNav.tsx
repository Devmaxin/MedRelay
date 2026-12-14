"use client";

import { useEffect } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { ArrowUpRight, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { useRole } from "@/features/wallet/RoleProvider";
import { getGnoConfig } from "@/lib/config/env";
import { LogoMark } from "./Logo";
import { SidebarIdentity, type AppShellVariant } from "./AppSidebar";
import {
  filterWorkspaceNav,
  groupNav,
  isNavActive,
  regulatorNav,
} from "./app-nav";

interface MobileNavProps {
  isOpen: boolean;
  onClose: () => void;
  type: AppShellVariant;
}

export function MobileNav({ isOpen, onClose, type }: MobileNavProps) {
  const pathname = usePathname();
  const { role, phase } = useRole();

  useEffect(() => {
    if (!isOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") onClose();
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = original;
      document.removeEventListener("keydown", onKey);
    };
  }, [isOpen, onClose]);

  if (!isOpen) return null;
  if (phase !== "resolved") return null;
  if (type === "workspace" && role.kind !== "organization") return null;
  if (type === "regulator" && role.kind !== "regulator") return null;

  const isWorkspace = type === "workspace";
  const items =
    isWorkspace && role.kind === "organization" ? filterWorkspaceNav(role.org) : regulatorNav;
  const groups = groupNav(items);
  const config = getGnoConfig();

  return (
    <div className="fixed inset-0 z-50 lg:hidden">
      <div className="absolute inset-0 bg-mr-overlay animate-fade-in" onClick={onClose} aria-hidden="true" />
      <div
        role="dialog"
        aria-modal="true"
        aria-label={isWorkspace ? "Workspace navigation" : "Regulator console navigation"}
        className="absolute inset-y-0 left-0 flex w-[300px] max-w-[86vw] flex-col border-r border-mr-border bg-mr-surface shadow-[var(--shadow-dialog)] animate-fade-in"
      >
        <div className="flex h-[60px] flex-none items-center justify-between border-b border-mr-border px-4">
          <Link
            href={isWorkspace ? "/app" : "/regulator"}
            onClick={onClose}
            className="inline-flex items-center gap-2.5"
          >
            <LogoMark className="h-8 w-8" />
            <span className="font-display text-[16px] font-semibold tracking-[-0.03em] text-mr-text">
              {isWorkspace ? "Workspace" : "Regulator"}
            </span>
          </Link>
          <button
            type="button"
            onClick={onClose}
            aria-label="Close navigation"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-mr-text-muted transition-colors hover:bg-mr-surface-subtle hover:text-mr-text"
          >
            <X className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>

        <div className="px-3 pt-3">
          <SidebarIdentity variant={type} />
        </div>

        <nav className="mt-2 flex-1 overflow-y-auto px-2 pb-4">
          {groups.map((group, groupIndex) => (
            <div key={group.group} className={cn(groupIndex > 0 && "mt-4")}>
              {groupIndex > 0 && <div className="mx-2 mb-3 border-t border-mr-border" aria-hidden="true" />}
              <p className="px-2 pb-1.5 text-[11px] font-semibold uppercase tracking-[0.1em] text-mr-text-subtle">
                {group.group}
              </p>
              <ul className="space-y-0.5">
                {group.items.map((item) => {
                  const Icon = item.icon;
                  const active = isNavActive(item, pathname);
                  return (
                    <li key={item.href}>
                      <Link
                        href={item.href}
                        onClick={onClose}
                        aria-current={active ? "page" : undefined}
                        className={cn(
                          "relative flex items-center gap-2.5 rounded-md px-2.5 py-2.5 text-[13.5px] font-medium transition-colors",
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
                        {item.label}
                      </Link>
                    </li>
                  );
                })}
              </ul>
            </div>
          ))}
        </nav>

        <div className="flex-none border-t border-mr-border p-3">
          <div className="flex items-center justify-between px-1">
            <span className="inline-flex items-center gap-1.5 text-[11px] text-mr-text-subtle">
              <span className="h-1.5 w-1.5 rounded-full bg-mr-success" aria-hidden="true" />
              <span className="font-mono">{config.chainId}</span>
            </span>
            <Link
              href="/"
              onClick={onClose}
              className="inline-flex items-center gap-1 text-[12px] font-medium text-mr-text-muted hover:text-mr-text"
            >
              Public site
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          </div>
        </div>
      </div>
    </div>
  );
}
