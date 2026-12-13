"use client";

import { cn } from "@/lib/utils/cn";
import { AlertCircle, RefreshCw } from "lucide-react";
import { Button } from "./button";

interface PartialNoticeProps {
  scanned: number;
  total?: number;
  capped: boolean;
  failures: number;
  notes?: string[];
  onRefresh?: () => void;
  className?: string;
}

export function PartialNotice({ scanned, total, capped, failures, notes, onRefresh, className }: PartialNoticeProps) {
  const isComplete = !capped && failures === 0;
  const isPartial = capped || failures > 0;

  if (isComplete) return null;

  return (
    <div
      className={cn(
        "flex items-start gap-3 p-4 rounded-lg border",
        "bg-mr-warning-soft border-mr-warning/20",
        className
      )}
      role="status"
      aria-live="polite"
    >
      <AlertCircle className="flex-shrink-0 h-5 w-5 text-mr-warning mt-0.5" aria-hidden="true" />
      <div className="flex-1 min-w-0">
        <p className="text-sm font-medium text-mr-warning">
          {capped ? "Partial data" : "Data partially unavailable"}
        </p>
        <div className="mt-1.5 flex flex-wrap gap-4 text-sm text-mr-text-muted">
          <span>Scanned: {scanned}{total ? ` of ${total}` : ""}</span>
          {failures > 0 && <span className="text-mr-danger">Failed: {failures}</span>}
          {capped && <span className="text-mr-warning">Capped</span>}
        </div>
        {notes && notes.length > 0 && (
          <ul className="mt-2 list-disc list-inside text-sm text-mr-text-muted space-y-0.5">
            {notes.map((note, i) => (
              <li key={i}>{note}</li>
            ))}
          </ul>
        )}
        <div className="mt-3 flex gap-2">
          {onRefresh && (
            <Button variant="secondary" size="sm" onClick={onRefresh} icon={<RefreshCw className="h-4 w-4" />}>
              Refresh
            </Button>
          )}
        </div>
      </div>
    </div>
  );
}

export function PartialBanner({ message, onRefresh, className }: { message: string; onRefresh?: () => void; className?: string }) {
  return (
    <div className={cn(
      "flex items-center justify-between gap-4 p-4 rounded-lg border",
      "bg-mr-warning-soft border-mr-warning/20",
      className
    )} role="status">
      <span className="text-sm text-mr-warning">{message}</span>
      {onRefresh && (
        <Button variant="secondary" size="sm" onClick={onRefresh}>
          Refresh
        </Button>
      )}
    </div>
  );
}