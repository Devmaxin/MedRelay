"use client";

import { Notice } from "./PageState";
import type { TraversalReport } from "@/lib/types/medrelay";

/** Coverage notice for any list assembled from more than one public read. */
export function TraversalNotice({ report, children }: { report: TraversalReport; children?: React.ReactNode }) {
  if (report.complete) return null;
  return (
    <Notice
      tone="warning"
      title="Partial derived data — not a complete chain index"
    >
      {children}
      <p className="mt-1">
        This list was assembled from {report.scanned} public read{report.scanned === 1 ? "" : "s"}.
        {report.capped ? " A traversal cap was reached." : ""}
        {report.failures > 0 ? ` ${report.failures} read${report.failures === 1 ? "" : "s"} failed.` : ""}
      </p>
      {report.notes.length > 0 ? (
        <ul className="mt-1 list-disc pl-4">
          {report.notes.map((note) => (
            <li key={note}>{note}</li>
          ))}
        </ul>
      ) : null}
    </Notice>
  );
}

/** "Data as of" line for a screen that has no automatic refresh. */
export function DataAsOf({ at, onRefresh, label = "Data as of" }: { at: string; onRefresh?: () => void; label?: string }) {
  return (
    <div className="flex flex-wrap items-center gap-2 text-xs text-mr-text-muted">
      <span>
        {label} {at.slice(0, 19).replace("T", " ")} UTC
      </span>
      {onRefresh ? (
        <button type="button" className="font-medium text-mr-brand hover:underline" onClick={onRefresh}>
          Refresh
        </button>
      ) : null}
    </div>
  );
}
