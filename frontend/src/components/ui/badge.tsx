"use client";

import { HTMLAttributes, forwardRef } from "react";
import { cn } from "@/lib/utils/cn";

export type BadgeTone = "neutral" | "success" | "warning" | "danger" | "info" | "brand";

const toneStyles: Record<BadgeTone, string> = {
  neutral: "bg-mr-surface-subtle text-mr-text-muted",
  success: "bg-mr-success-soft text-mr-success",
  warning: "bg-mr-warning-soft text-mr-warning",
  danger: "bg-mr-danger-soft text-mr-danger",
  info: "bg-mr-info-soft text-mr-info",
  brand: "bg-mr-brand-soft text-mr-brand-ink",
};

const dotStyles: Record<BadgeTone, string> = {
  neutral: "bg-mr-text-subtle",
  success: "bg-mr-success",
  warning: "bg-mr-warning",
  danger: "bg-mr-danger",
  info: "bg-mr-info",
  brand: "bg-mr-brand",
};

export interface BadgeProps extends HTMLAttributes<HTMLSpanElement> {
  tone?: BadgeTone;
  icon?: React.ReactNode;
  dot?: boolean;
}

export const Badge = forwardRef<HTMLSpanElement, BadgeProps>(
  ({ className, tone = "neutral", icon, dot = false, children, ...props }, ref) => {
    return (
      <span
        ref={ref}
        className={cn(
          "inline-flex items-center gap-1.5 rounded-full px-2 py-0.5 text-[11px] font-medium leading-5",
          toneStyles[tone],
          className
        )}
        {...props}
      >
        {dot && <span className={cn("h-1.5 w-1.5 rounded-full", dotStyles[tone])} aria-hidden="true" />}
        {icon && <span className="flex-shrink-0" aria-hidden="true">{icon}</span>}
        {children}
      </span>
    );
  }
);

Badge.displayName = "Badge";

export type StatusBadgeTone = "pending" | "active" | "suspended" | "recalled" | "expired" | "valid" | "registered";

const statusStyles: Record<StatusBadgeTone, { tone: BadgeTone; label: string }> = {
  pending: { tone: "warning", label: "Pending" },
  active: { tone: "success", label: "Active" },
  suspended: { tone: "danger", label: "Suspended" },
  recalled: { tone: "danger", label: "Recalled" },
  expired: { tone: "warning", label: "Expired" },
  valid: { tone: "success", label: "Valid" },
  registered: { tone: "neutral", label: "Registered" },
};

export interface StatusBadgeProps {
  status: StatusBadgeTone;
  className?: string;
}

export function StatusBadge({ status, className }: StatusBadgeProps) {
  const { tone, label } = statusStyles[status];
  return (
    <Badge tone={tone} dot className={className}>
      {label}
    </Badge>
  );
}

export type SeverityBadgeTone = "low" | "medium" | "high" | "critical";

const severityStyles: Record<SeverityBadgeTone, { tone: BadgeTone; label: string }> = {
  low: { tone: "neutral", label: "Low" },
  medium: { tone: "warning", label: "Medium" },
  high: { tone: "danger", label: "High" },
  critical: { tone: "danger", label: "Critical" },
};

export interface SeverityBadgeProps {
  severity: SeverityBadgeTone;
  className?: string;
}

export function SeverityBadge({ severity, className }: SeverityBadgeProps) {
  const { tone, label } = severityStyles[severity];
  return (
    <Badge tone={tone} dot className={className}>
      {label}
    </Badge>
  );
}
