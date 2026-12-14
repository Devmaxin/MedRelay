"use client";

import { cn } from "@/lib/utils/cn";
import { Button } from "./button";
import { AlertCircle, ServerCrash, AlertTriangle, SearchX, ShieldAlert } from "lucide-react";

type ErrorKind = "rpc_error" | "malformed" | "not_found" | "unauthorized" | "generic";

interface ErrorStateProps {
  type?: ErrorKind;
  title?: string;
  message: string;
  details?: string;
  onRetry?: () => void;
  onBack?: () => void;
  className?: string;
}

const defaultTitles: Record<ErrorKind, string> = {
  rpc_error: "The node did not respond",
  malformed: "Unexpected record shape",
  not_found: "No record with that identifier",
  unauthorized: "This wallet cannot do that",
  generic: "Something went wrong",
};

const defaultMessages: Record<ErrorKind, string> = {
  rpc_error:
    "The Gno node could not be reached, so nothing could be read. This is a network problem, not a missing record.",
  malformed:
    "The node answered, but the data did not match the shape this app expects for that record.",
  not_found: "The node answered, and no record exists with that identifier.",
  unauthorized: "The connected wallet is not authorized to perform this action in the realm.",
  generic: "The action could not be completed.",
};

const icons = {
  rpc_error: ServerCrash,
  malformed: AlertTriangle,
  not_found: SearchX,
  unauthorized: ShieldAlert,
  generic: AlertCircle,
};

const tones: Record<ErrorKind, { wrap: string; icon: string }> = {
  rpc_error: { wrap: "border-mr-danger/25 bg-mr-danger-soft/40", icon: "text-mr-danger" },
  malformed: { wrap: "border-mr-warning/25 bg-mr-warning-soft/40", icon: "text-mr-warning" },
  not_found: { wrap: "border-mr-border bg-mr-surface", icon: "text-mr-text-subtle" },
  unauthorized: { wrap: "border-mr-warning/25 bg-mr-warning-soft/40", icon: "text-mr-warning" },
  generic: { wrap: "border-mr-danger/25 bg-mr-danger-soft/40", icon: "text-mr-danger" },
};

export function ErrorState({ type = "generic", title, message, details, onRetry, onBack, className }: ErrorStateProps) {
  const Icon = icons[type] || AlertCircle;
  const tone = tones[type] || tones.generic;

  return (
    <div className={cn("rounded-xl border p-6", tone.wrap, className)} role="alert">
      <div className="flex gap-3.5">
        <span className={cn("flex h-10 w-10 flex-none items-center justify-center rounded-full bg-mr-surface", tone.icon)} aria-hidden="true">
          <Icon className="h-5 w-5" />
        </span>
        <div className="min-w-0 flex-1">
          <h3 className="text-[15px] font-medium text-mr-text">{title || defaultTitles[type]}</h3>
          <p className="mt-1 text-[13.5px] leading-relaxed text-mr-text-muted">
            {message || defaultMessages[type]}
          </p>
          {details && (
            <details className="mt-3">
              <summary className="cursor-pointer text-[12px] text-mr-text-subtle">Technical details</summary>
              <pre className="mt-2 max-h-40 overflow-auto rounded-md bg-mr-surface-subtle p-3 text-[12px] text-mr-text-subtle">
                {details}
              </pre>
            </details>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {onRetry && (
              <Button variant="secondary" onClick={onRetry} size="sm">
                Try again
              </Button>
            )}
            {onBack && (
              <Button variant="ghost" onClick={onBack} size="sm">
                Go back
              </Button>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

export function ErrorTableRow({ message, onRetry, colSpan = 99 }: { message: string; onRetry?: () => void; colSpan?: number }) {
  return (
    <tr>
      <td colSpan={colSpan} className="px-4 py-8">
        <div className="flex flex-wrap items-center justify-center gap-3 text-center">
          <AlertCircle className="h-5 w-5 text-mr-danger" aria-hidden="true" />
          <span className="text-[13.5px] text-mr-text-muted">{message}</span>
          {onRetry && (
            <Button variant="secondary" size="sm" onClick={onRetry}>
              Try again
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}
