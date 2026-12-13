"use client";

import { useEffect } from "react";
import { Button } from "@/components/ui/button";
import { RefreshCw, AlertCircle, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils/cn";

interface ErrorProps {
  error: Error & { digest?: string };
  reset: () => void;
}

export default function Error({ error, reset }: ErrorProps) {
  useEffect(() => {
    console.error("Application error:", error);
  }, [error]);

  const isNetworkError = error.message.includes("fetch") || error.message.includes("network");
  const isRpcError = error.message.includes("RPC") || error.message.includes("rpc");

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="max-w-md text-center px-4">
        <div className="w-16 h-16 rounded-full bg-mr-danger-soft flex items-center justify-center mx-auto mb-6">
          <AlertCircle className="h-8 w-8 text-mr-danger" aria-hidden="true" />
        </div>
        <h1 className="text-h1 text-mr-text mb-2">Something went wrong</h1>
        <p className="text-body text-mr-text-muted mb-6">
          An unexpected error occurred. Our team has been notified.
        </p>

        <details className="mb-6 text-left">
          <summary className="text-small text-mr-text-muted cursor-pointer">
            Technical details
          </summary>
          <pre className="mt-2 p-3 text-xs text-mr-text-subtle bg-mr-surface-subtle rounded-md overflow-auto max-h-40 text-left">
            {error.message}
            {error.digest && `\nDigest: ${error.digest}`}
            {error.stack && `\n\nStack:\n${error.stack}`}
          </pre>
        </details>

        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          <Button
            variant="primary"
            onClick={reset}
            icon={<RotateCcw className="h-4 w-4" />}
          >
            Try again
          </Button>
          <Button variant="secondary" onClick={() => window.location.href = "/"}>
            <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Public site
          </Button>
        </div>

        <p className="mt-6 text-sm text-mr-text-muted">
          If the problem persists, please try again later or contact support.
        </p>
      </div>
    </div>
  );
}

export function GlobalError({ error, reset }: { error: Error; reset: () => void }) {
  return <Error error={error} reset={reset} />;
}