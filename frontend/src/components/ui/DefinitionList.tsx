"use client";

import { cn } from "@/lib/utils/cn";

interface DefinitionListProps {
  items: { label: string; value: React.ReactNode; mono?: boolean; copyable?: boolean }[];
  className?: string;
  layout?: "grid" | "stack";
}

export function DefinitionList({ items, className, layout = "grid" }: DefinitionListProps) {
  return (
    <dl className={cn("divide-y divide-mr-border", className)}>
      {items.map((item, i) => (
        <div
          key={`${item.label}-${i}`}
          className={cn(
            "gap-1 py-2.5 first:pt-0 last:pb-0",
            layout === "grid"
              ? "grid sm:grid-cols-[minmax(0,180px)_1fr] sm:items-baseline sm:gap-6"
              : "flex flex-col"
          )}
        >
          <dt className="text-[12px] font-medium text-mr-text-subtle">{item.label}</dt>
          <dd
            className={cn(
              "break-words text-[13.5px] text-mr-text",
              item.mono && "font-mono text-[12.5px]",
              item.copyable && "select-all"
            )}
          >
            {item.value}
          </dd>
        </div>
      ))}
    </dl>
  );
}

interface StatProps {
  label: string;
  value: string | number;
  delta?: string;
  qualifier?: string;
  icon?: React.ReactNode;
  className?: string;
  unavailable?: boolean;
}

export function Stat({ label, value, delta, qualifier, icon, className, unavailable }: StatProps) {
  return (
    <div
      className={cn(
        "rounded-lg bg-mr-surface px-4 py-3.5 ring-1 ring-mr-border",
        className
      )}
    >
      <dt className="flex items-center gap-1.5 text-[11px] font-semibold uppercase tracking-[0.08em] text-mr-text-subtle">
        {icon && <span className="text-mr-text-subtle [&>svg]:h-3.5 [&>svg]:w-3.5">{icon}</span>}
        {label}
      </dt>
      <dd
        className={cn(
          "mt-1.5 font-display text-[24px] font-semibold leading-none tracking-[-0.02em] tabular-nums text-mr-text",
          unavailable && "text-mr-text-muted"
        )}
      >
        {unavailable ? "—" : value}
        {delta && (
          <span className="ml-2 font-sans text-[12px] font-normal tracking-normal text-mr-text-muted">
            {delta}
          </span>
        )}
      </dd>
      {qualifier && <p className="mt-1.5 text-[12px] leading-snug text-mr-text-subtle">{qualifier}</p>}
    </div>
  );
}
