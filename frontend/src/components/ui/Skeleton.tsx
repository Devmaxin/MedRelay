"use client";

import { cn } from "@/lib/utils/cn";

interface SkeletonProps extends React.HTMLAttributes<HTMLDivElement> {
  variant?: "text" | "circular" | "rectangular";
  width?: string;
  height?: string;
}

export function Skeleton({ className, variant = "text", width, height, ...props }: SkeletonProps) {
  const baseStyles = "animate-pulse-subtle bg-mr-border rounded";

  const variantStyles = {
    text: "h-4 rounded",
    circular: "rounded-full",
    rectangular: "rounded-md",
  };

  return (
    <div
      className={cn(baseStyles, variantStyles[variant], className)}
      style={{ width, height }}
      {...props}
    />
  );
}

export function SkeletonText({ lines = 3, className }: { lines?: number; className?: string }) {
  return (
    <div className={cn("space-y-2", className)}>
      {Array.from({ length: lines }, (_, i) => (
        <Skeleton key={i} variant="text" width={i === lines - 1 ? "60%" : "100%"} />
      ))}
    </div>
  );
}

export function SkeletonTable({ rows = 5, columns = 4, className }: { rows?: number; columns?: number; className?: string }) {
  return (
    <div className={cn("table-container", className)}>
      <table className="w-full">
        <thead>
          <tr className="bg-mr-surface-subtle h-9">
            {Array.from({ length: columns }, (_, i) => (
              <th key={i} className="px-4 text-left text-caption text-mr-text-muted">
                <Skeleton variant="text" width="80%" />
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {Array.from({ length: rows }, (_, row) => (
            <tr key={row} className="border-t border-mr-border h-11">
              {Array.from({ length: columns }, (_, col) => (
                <td key={col} className="px-4">
                  <Skeleton variant="text" width={col === 0 ? "100%" : "60%"} />
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}

export function SkeletonCard({ className }: { className?: string }) {
  return (
    <div className="panel p-5">
      <div className="flex items-center gap-4">
        <Skeleton variant="circular" width="48" height="48" />
        <div className="flex-1 space-y-2">
          <Skeleton variant="text" width="40%" />
          <Skeleton variant="text" width="60%" />
        </div>
      </div>
    </div>
  );
}