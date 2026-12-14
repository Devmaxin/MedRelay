"use client";

import { Menu, PanelLeftClose, PanelLeftOpen, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { ThemeToggle } from "@/components/theme/ThemeToggle";
import { WalletStatus } from "./WalletStatus";

interface TopbarProps {
  title: string;
  breadcrumbs?: React.ReactNode;
  actions?: React.ReactNode;
  onMenuClick: () => void;
  isMobileMenuOpen: boolean;
  collapsed?: boolean;
  onToggleCollapsed?: () => void;
}

export function Topbar({
  title,
  breadcrumbs,
  actions,
  onMenuClick,
  isMobileMenuOpen,
  collapsed = false,
  onToggleCollapsed,
}: TopbarProps) {
  return (
    <header className="sticky top-0 z-20 h-[60px] flex-none border-b border-mr-border bg-mr-canvas/85 backdrop-blur-md">
      <div className="flex h-full items-center gap-2 px-4 sm:gap-3 sm:px-6 lg:px-8">
        <button
          type="button"
          className="inline-flex h-9 w-9 flex-none items-center justify-center rounded-md text-mr-text-muted transition-colors hover:bg-mr-surface-subtle hover:text-mr-text lg:hidden"
          onClick={onMenuClick}
          aria-label={isMobileMenuOpen ? "Close navigation" : "Open navigation"}
          aria-expanded={isMobileMenuOpen}
        >
          {isMobileMenuOpen ? (
            <X className="h-5 w-5" aria-hidden="true" />
          ) : (
            <Menu className="h-5 w-5" aria-hidden="true" />
          )}
        </button>

        {onToggleCollapsed && (
          <button
            type="button"
            onClick={onToggleCollapsed}
            aria-label={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            title={collapsed ? "Expand sidebar" : "Collapse sidebar"}
            className="hidden h-9 w-9 flex-none items-center justify-center rounded-md text-mr-text-muted transition-colors hover:bg-mr-surface-subtle hover:text-mr-text lg:inline-flex"
          >
            {collapsed ? (
              <PanelLeftOpen className="h-[18px] w-[18px]" aria-hidden="true" />
            ) : (
              <PanelLeftClose className="h-[18px] w-[18px]" aria-hidden="true" />
            )}
          </button>
        )}

        <div className="min-w-0 flex-1">
          {breadcrumbs ? (
            breadcrumbs
          ) : (
            <span className="text-[13px] font-medium text-mr-text-muted">{title}</span>
          )}
        </div>

        <div className="flex flex-none items-center gap-1.5 sm:gap-2">
          {actions}
          <ThemeToggle />
          <WalletStatus />
        </div>
      </div>
    </header>
  );
}

/** Page-level action row for a topbar, kept visually quieter than page buttons. */
export function TopbarAction({
  children,
  className,
}: {
  children: React.ReactNode;
  className?: string;
}) {
  return <div className={cn("hidden items-center gap-2 sm:flex", className)}>{children}</div>;
}
