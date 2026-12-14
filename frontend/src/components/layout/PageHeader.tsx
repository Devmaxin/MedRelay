"use client";

import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface PageHeaderProps {
  title: string;
  description?: string;
  /** Reserved: headers no longer render a kicker above the title. */
  eyebrow?: string;
  badges?: { label: string; tone: "neutral" | "success" | "warning" | "danger" | "info" | "brand" }[];
  action?: { label: string; onClick: () => void; variant?: "primary" | "secondary" | "ghost" };
  actions?: React.ReactNode;
  metadata?: { label: string; value: string }[];
  className?: string;
}

export function PageHeader({
  title,
  description,
  badges = [],
  action,
  actions,
  metadata = [],
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("mb-8 border-b border-mr-border pb-7", className)}>
      <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
        <div className="min-w-0">
          <h1 className="mt-2 font-display text-[clamp(1.65rem,1.35rem+1vw,2.15rem)] font-semibold leading-[1.12] tracking-[-0.03em] text-mr-text text-balance">
            {title}
          </h1>
          {description && (
            <p className="mt-3 max-w-2xl text-[14.5px] leading-relaxed text-mr-text-muted">
              {description}
            </p>
          )}

          {badges.length > 0 && (
            <div className="mt-4 flex flex-wrap items-center gap-2">
              {badges.map((badge, i) => (
                <Badge key={`${badge.label}-${i}`} tone={badge.tone} dot>
                  {badge.label}
                </Badge>
              ))}
            </div>
          )}

          {metadata.length > 0 && (
            <dl className="mt-4 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-mr-text-subtle">
              {metadata.map((item, i) => (
                <div key={`${item.label}-${i}`} className="flex items-baseline gap-1.5">
                  <dt>{item.label}</dt>
                  <dd className="font-mono text-mr-text-muted">{item.value}</dd>
                </div>
              ))}
            </dl>
          )}
        </div>

        {(actions || action) && (
          <div className="flex flex-none flex-wrap items-center gap-2">
            {actions}
            {action && (
              <Button variant={action.variant || "primary"} onClick={action.onClick}>
                {action.label}
              </Button>
            )}
          </div>
        )}
      </div>
    </header>
  );
}

export function SectionHeader({
  title,
  description,
  action,
  actions,
  className,
}: {
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void; variant?: "primary" | "secondary" | "ghost" };
  actions?: React.ReactNode;
  className?: string;
}) {
  return (
    <div
      className={cn(
        "mb-4 flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between",
        className
      )}
    >
      <div className="min-w-0">
        <h2 className="text-[17px] font-semibold leading-snug tracking-[-0.015em] text-mr-text">
          {title}
        </h2>
        {description && <p className="mt-1 text-[13px] leading-relaxed text-mr-text-muted">{description}</p>}
      </div>
      {(actions || action) && (
        <div className="flex flex-none flex-wrap items-center gap-2">
          {actions}
          {action && (
            <Button
              variant={action.variant || "secondary"}
              size="sm"
              onClick={action.onClick}
              className="w-full sm:w-auto"
            >
              {action.label}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
