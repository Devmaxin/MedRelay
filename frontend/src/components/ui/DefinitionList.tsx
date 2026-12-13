"use client";

import { cn } from "@/lib/utils/cn";

interface DefinitionListProps {
  items: { label: string; value: React.ReactNode; mono?: boolean; copyable?: boolean }[];
  className?: string;
  layout?: "grid" | "stack";
}

export function DefinitionList({ items, className, layout = "grid" }: DefinitionListProps) {
  if (layout === "stack") {
    return (
      <dl className={cn("space-y-3", className)}>
        {items.map((item, i) => (
          <div key={i} className="flex flex-col sm:flex-row sm:items-center gap-2">
            <dt className="text-xs uppercase tracking-wide text-mr-text-muted shrink-0 w-full sm:w-48">
              {item.label}
            </dt>
            <dd className={cn(
              "text-sm text-mr-text flex-1 break-all",
              item.mono && "font-mono",
              item.copyable && "cursor-pointer select-all"
            )}>
              {item.value}
            </dd>
          </div>
        ))}
      </dl>
    );
  }

  return (
    <dl className={cn("grid gap-4", className)}>
      {items.map((item, i) => (
        <div key={i} className="flex flex-col sm:flex-row sm:items-center gap-2">
          <dt className="text-xs uppercase tracking-wide text-mr-text-muted shrink-0 w-full sm:w-48">
            {item.label}
          </dt>
          <dd className={cn(
            "text-sm text-mr-text flex-1 break-all",
            item.mono && "font-mono",
            item.copyable && "cursor-pointer select-all"
          )}>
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
    <div className={cn("panel p-4", className)}>
      {icon && <div className="flex-shrink-0 text-mr-text-muted mb-2">{icon}</div>}
      <dt className="text-caption text-mr-text-muted">{label}</dt>
      <dd className={cn(
        "mt-1 text-2xl sm:text-3xl font-semibold tabular-nums",
        unavailable && "text-mr-text-muted"
      )}>
        {unavailable ? "—" : value}
        {delta && <span className="text-sm font-normal text-mr-text-muted ml-2">{delta}</span>}
      </dd>
      {qualifier && <p className="mt-1 text-xs text-mr-text-subtle">{qualifier}</p>}
    </div>
  );
}