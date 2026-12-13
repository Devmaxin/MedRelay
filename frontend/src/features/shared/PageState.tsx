"use client";

import { AlertCircle, Info, ShieldCheck } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Skeleton, SkeletonText } from "@/components/ui/Skeleton";
import { cn } from "@/lib/utils/cn";

export function LoadingPanel({ label = "Reading from the ledger…" }: { label?: string }) {
  return (
    <Card aria-busy="true" aria-live="polite">
      <CardContent className="space-y-4">
        <p className="text-caption text-mr-text-muted">{label}</p>
        <SkeletonText lines={4} />
        <Skeleton variant="rectangular" height="120px" />
      </CardContent>
    </Card>
  );
}

export function Notice({
  tone = "info",
  title,
  children,
  className,
}: {
  tone?: "info" | "warning" | "danger" | "neutral";
  title?: string;
  children: React.ReactNode;
  className?: string;
}) {
  const tones = {
    info: "border-mr-info/20 bg-mr-info-soft text-mr-info",
    warning: "border-mr-warning/20 bg-mr-warning-soft text-mr-warning",
    danger: "border-mr-danger/20 bg-mr-danger-soft text-mr-danger",
    neutral: "border-mr-border bg-mr-surface-subtle text-mr-text-muted",
  } as const;
  const Icon = tone === "danger" || tone === "warning" ? AlertCircle : tone === "info" ? Info : ShieldCheck;
  return (
    <div className={cn("flex items-start gap-3 rounded-lg border p-3", tones[tone], className)} role="status">
      <Icon className="mt-0.5 size-4 shrink-0" aria-hidden="true" />
      <div className="min-w-0 text-sm">
        {title ? <p className="font-medium">{title}</p> : null}
        <div className={cn(title && "mt-1", "text-mr-text-muted")}>{children}</div>
      </div>
    </div>
  );
}

/**
 * Separates what the ledger recorded from what an actor claimed, and from what
 * the physical world did. Used on every page that shows recall responses.
 */
export function ProvenanceLegend({ className }: { className?: string }) {
  return (
    <div className={cn("grid gap-3 text-xs sm:grid-cols-3", className)}>
      <div className="rounded-md border border-mr-border bg-mr-surface p-3">
        <p className="font-medium text-mr-text">Ledger fact</p>
        <p className="mt-1 text-mr-text-muted">
          Written by a transaction and read back from the realm.
        </p>
      </div>
      <div className="rounded-md border border-mr-warning/20 bg-mr-warning-soft p-3">
        <p className="font-medium text-mr-warning">Self-reported claim</p>
        <p className="mt-1 text-mr-text-muted">
          Quantities an organization reported. The realm stores them; it cannot verify them.
        </p>
      </div>
      <div className="rounded-md border border-mr-border bg-mr-surface p-3">
        <p className="font-medium text-mr-text">Physical world</p>
        <p className="mt-1 text-mr-text-muted">
          Not established by the ledger. A matching record does not prove a package is genuine.
        </p>
      </div>
    </div>
  );
}

export function UnavailableValue({ reason }: { reason?: string }) {
  return (
    <span className="text-mr-text-muted" title={reason}>
      Unavailable
    </span>
  );
}
