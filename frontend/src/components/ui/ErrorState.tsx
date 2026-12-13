"use client";

import { cn } from "@/lib/utils/cn";
import { Button } from "./button";
import { AlertCircle, ServerCrash, AlertTriangle } from "lucide-react";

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
  rpc_error: "The node could not answer",
  malformed: "The answer did not match the expected record",
  not_found: "Record not found",
  unauthorized: "Access denied",
  generic: "Something went wrong",
};

const icons = {
  rpc_error: ServerCrash,
  malformed: AlertTriangle,
  not_found: AlertTriangle,
  unauthorized: AlertCircle,
  generic: AlertCircle,
};

const tones: Record<ErrorKind, "danger" | "warning" | "neutral"> = {
  rpc_error: "danger",
  malformed: "warning",
  not_found: "neutral",
  unauthorized: "warning",
  generic: "danger",
};

export function ErrorState({ type = "generic", title, message, details, onRetry, onBack, className }: ErrorStateProps) {
  const Icon = icons[type] || AlertCircle;
  const tone = tones[type] || "danger";

  return (
    <div className="panel p-6" role="alert">
      <div className="flex gap-3">
        <span className="flex-shrink-0 text-mr-danger" aria-hidden="true">
          <Icon className="h-6 w-6" />
        </span>
        <div className="flex-1 min-w-0">
          <h3 className="text-h3 text-mr-text">{title || defaultTitles[type]}</h3>
          <p className="text-body text-mr-text-muted mt-1">{message}</p>
          {details && (
            <details className="mt-3">
              <summary className="text-small text-mr-text-muted cursor-pointer">Technical details</summary>
              <pre className="mt-2 p-3 text-xs text-mr-text-subtle bg-mr-surface-subtle rounded-md overflow-auto max-h-40">
                {details}
              </pre>
            </details>
          )}
          <div className="mt-4 flex flex-wrap gap-2">
            {onRetry && (
              <Button variant="primary" onClick={onRetry} size="sm">
                Retry
              </Button>
            )}
            {onBack && (
              <Button variant="secondary" onClick={onBack} size="sm">
                Back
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
      <td colSpan={colSpan} className="py-8 px-4">
        <div className="flex items-center justify-center gap-3 p-4">
          <AlertCircle className="h-5 w-5 text-mr-danger" aria-hidden="true" />
          <div className="text-mr-text-muted">{message}</div>
          {onRetry && (
            <Button variant="primary" size="sm" onClick={onRetry}>
              Retry
            </Button>
          )}
        </div>
      </td>
    </tr>
  );
}