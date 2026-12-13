"use client";

import { HTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info" | "brand";

const toneStyles: Record<BadgeTone, string> = {
  neutral: "bg-mr-surface-subtle text-mr-text-muted border border-mr-border",
  success: "bg-mr-success-soft text-mr-success border border-mr-success/20",
  warning: "bg-mr-warning-soft text-mr-warning border border-mr-warning/20",
  danger: "bg-mr-danger-soft text-mr-danger border border-mr-danger/20",
  info: "bg-mr-info-soft text-mr-info border border-mr-info/20",
  brand: "bg-mr-brand-soft text-mr-brand-strong border border-mr-brand-border",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  icon?: React.ReactNode;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, tone = "neutral", icon, children, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-caption font-medium",
          toneStyles[tone],
          className
        )}
        {...props}
      >
        {icon && <span className="flex-shrink-0" aria-hidden="true">{icon}</span>}
        {children}
      </span>
    );
  }
);

Badge.displayName = "Badge";

export type StatusBadgeTone = "pending" | "active" | "suspended" | "recalled" | "expired" | "valid" | "registered";

const statusStyles: Record<StatusBadgeTone, { tone: "neutral" | "success" | "warning" | "danger"; icon?: string }> = {
  pending: { tone: "warning", icon: "⏳" },
  active: { tone: "success", icon: "✓" },
  suspended: { tone: "danger", icon: "⏸" },
  recalled: { tone: "danger", icon: "⚠" },
  expired: { tone: "warning", icon: "⏳" },
  valid: { tone: "success", icon: "✓" },
  registered: { tone: "neutral", icon: "📋" },
};

export interface StatusBadgeProps {
  status: StatusBadgeTone;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const { tone, icon } = statusStyles[status];
  const label = status.charAt(0).toUpperCase() + status.slice(1);

  return (
    <Badge tone={tone} className={className} icon={icon && <span aria-hidden="true">{icon}</span>}>
      {label}
    </Badge>
  );
}

export type SeverityBadgeTone = "low" | "medium" | "high" | "critical";

const severityStyles: Record<SeverityBadgeTone, { tone: "neutral" | "warning" | "danger"; icon?: string }> = {
  low: { tone: "neutral", icon: "▼" },
  medium: { tone: "warning", icon: "▲" },
  high: { tone: "danger", icon: "▲" },
  critical: { tone: "danger", icon: "◆" },
};

export interface SeverityBadgeProps {
  severity: SeverityBadgeTone;
  className?: string;
}

export function SeverityBadge({ severity, className }: SeverityBadgeProps) {
  const { tone, icon } = severityStyles[severity];
  const label = severity.charAt(0).toUpperCase() + severity.slice(1);

  return (
    <Badge tone={tone} className={className} icon={icon && <span aria-hidden="true">{icon}</span>}>
      {label}
    </Badge>
  );
}