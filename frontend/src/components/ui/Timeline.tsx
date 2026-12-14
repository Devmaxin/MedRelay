"use client";

import { cn } from "@/lib/utils/cn";

export type TimelineTone = "neutral" | "brand" | "success" | "warning" | "danger" | "info";

export interface TimelineItem {
  title: string;
  description?: string;
  meta?: string;
  tone?: TimelineTone;
  icon?: React.ReactNode;
  current?: boolean;
}

const nodeStyles: Record<TimelineTone, string> = {
  neutral: "bg-mr-surface-subtle text-mr-text-muted ring-1 ring-mr-border",
  brand: "bg-mr-brand-soft text-mr-brand-ink ring-1 ring-mr-brand-border",
  success: "bg-mr-success-soft text-mr-success",
  warning: "bg-mr-warning-soft text-mr-warning",
  danger: "bg-mr-danger-soft text-mr-danger",
  info: "bg-mr-info-soft text-mr-info",
};

const dotStyles: Record<TimelineTone, string> = {
  neutral: "bg-mr-border-strong",
  brand: "bg-mr-brand",
  success: "bg-mr-success",
  warning: "bg-mr-warning",
  danger: "bg-mr-danger",
  info: "bg-mr-info",
};

export function Timeline({
  items,
  className,
  compact = false,
}: {
  items: TimelineItem[];
  className?: string;
  compact?: boolean;
}) {
  if (items.length === 0) {
    return <p className="py-6 text-[13px] text-mr-text-muted">No recorded events.</p>;
  }

  return (
    <ol className={cn("relative", className)}>
      {items.map((item, index) => {
        const tone = item.tone ?? "neutral";
        const isLast = index === items.length - 1;
        return (
          <li key={`${item.title}-${index}`} className={cn("relative flex gap-3.5", !isLast && (compact ? "pb-4" : "pb-6"))}>
            {!isLast && (
              <span
                className="absolute left-[13px] top-7 h-[calc(100%-1.5rem)] w-px bg-mr-border"
                aria-hidden="true"
              />
            )}
            <span
              className={cn(
                "relative z-[1] flex h-[27px] w-[27px] flex-none items-center justify-center rounded-full text-[11px] font-semibold tabular-nums",
                nodeStyles[tone],
                item.current && "ring-2 ring-mr-focus/40"
              )}
              aria-hidden="true"
            >
              {item.icon ?? <span className={cn("h-2 w-2 rounded-full", dotStyles[tone])} />}
            </span>
            <div className="min-w-0 flex-1 pt-0.5">
              <div className="flex flex-wrap items-baseline justify-between gap-x-4 gap-y-0.5">
                <p className="text-[13.5px] font-medium text-mr-text">{item.title}</p>
                {item.meta && (
                  <p className="font-mono text-[11px] text-mr-text-subtle">{item.meta}</p>
                )}
              </div>
              {item.description && (
                <p className="mt-1 text-[13px] leading-relaxed text-mr-text-muted">{item.description}</p>
              )}
            </div>
          </li>
        );
      })}
    </ol>
  );
}
