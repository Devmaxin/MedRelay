"use client";

import { cn } from "@/lib/utils/cn";
import { Button } from "./button";

interface EmptyStateProps {
  icon?: React.ReactNode;
  title: string;
  description?: string;
  action?: { label: string; onClick: () => void };
  className?: string;
}

export function EmptyState({ icon, title, description, action, className }: EmptyStateProps) {
  return (
    <div className={cn("flex flex-col items-center text-center py-12 px-4", className)}>
      {icon && <div className="flex-shrink-0 text-mr-text-muted mb-4">{icon}</div>}
      <h3 className="text-h3 text-mr-text mb-2">{title}</h3>
      {description && <p className="text-body text-mr-text-muted max-w-xs mx-auto">{description}</p>}
      {action && (
        <Button onClick={action.onClick} className="mt-4 w-auto">
          {action.label}
        </Button>
      )}
    </div>
  );
}

export function EmptyTableState({ title, description, action }: { title: string; description?: string; action?: { label: string; onClick: () => void } }) {
  return (
    <tr>
      <td colSpan={99} className="py-12 px-4">
        <EmptyState
          title={title}
          description={description}
          action={action}
        />
      </td>
    </tr>
  );
}