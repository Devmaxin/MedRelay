"use client";

import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";

interface PageHeaderProps {
  title: string;
  description?: string;
  eyebrow?: string;
  badges?: { label: string; tone: "neutral" | "success" | "warning" | "danger" | "info" | "brand" }[];
  action?: { label: string; onClick: () => void; variant?: "primary" | "secondary" | "ghost" };
  metadata?: { label: string; value: string }[];
  className?: string;
}

export function PageHeader({
  title,
  description,
  eyebrow,
  badges = [],
  action,
  metadata = [],
  className,
}: PageHeaderProps) {
  return (
    <header className={cn("flex flex-col sm:flex-row sm-items-start sm-justify-between gap-4 mb-6", className)}>
      <div className="flex flex-col gap-2">
        {eyebrow && (
          <span className="text-caption text-mr-brand-strong">{eyebrow}</span>
        )}
        <h1 className="text-h1 text-mr-text">{title}</h1>
        {description && <p className="text-body text-mr-text-muted">{description}</p>}
        {badges.length > 0 && (
          <div className="flex flex-wrap gap-2 mt-2">
            {badges.map((badge, i) => (
              <Badge key={i} tone={badge.tone}>
                {badge.label}
              </Badge>
            ))}
          </div>
        )}
        {metadata.length > 0 && (
          <dl className="flex flex-wrap gap-4 text-sm mt-2 text-mr-text-muted">
            {metadata.map((item, i) => (
              <div key={i} className="flex items-center gap-1">
                <dt className="text-mr-text-subtle">{item.label}:</dt>
                <dd className="text-mr-text font-mono text-sm">{item.value}</dd>
              </div>
            ))}
          </dl>
        )}
      </div>
      {action && (
        <div className="flex-shrink-0 mt-4 sm:mt-0">
          <Button variant={action.variant || "primary"} onClick={action.onClick}>
            {action.label}
          </Button>
        </div>
      )}
    </header>
  );
}

export function SectionHeader({ title, description, action, className }: {
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void; variant?: "primary" | "secondary" | "ghost" };
  className?: string;
}) {
  return (
    <div className={cn("flex flex-col sm:flex-row sm-items-center sm-justify-between gap-3 mb-4", className)}>
      <div>
        <h2 className="text-h2 text-mr-text">{title}</h2>
        {description && <p className="text-body text-mr-text-muted mt-0.5">{description}</p>}
      </div>
      {action && (
        <Button variant={action.variant || "primary"} onClick={action.onClick} className="w-full sm:w-auto">
          {action.label}
        </Button>
      )}
    </div>
  );
}