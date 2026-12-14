"use client";

import { cn } from "@/lib/utils/cn";
import { Button } from "./button";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  secondary?: React.ReactNode;
  className?: string;
}

export function EmptyState({ icon, title, description, action, secondary, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center px-6 py-14 text-center", className)}>
      {icon && (
        <div className="mb-4 flex h-11 w-11 items-center justify-center rounded-full bg-mr-surface-subtle text-mr-text-subtle">
          {icon}
        </div>
      )}
      <h3 className="text-[15px] font-medium text-mr-text">{title}</h3>
      {description && (
        <p className="mt-1.5 max-w-sm text-[13.5px] leading-relaxed text-mr-text-muted">{description}</p>
      )}
      {action && (
        <Button onClick={action.onClick} className="mt-5">
          {action.label}
        </Button>
      )}
      {secondary && <div className="mt-4">{secondary}</div>}
    </div>
  );
}

export function EmptyTableState({
  title,
  description,
  action,
}: {
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
}) {
  return (
    <div className="table-container">
      <EmptyState title={title} description={description} action={action} />
    </div>
  );
}
