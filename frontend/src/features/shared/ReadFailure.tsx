"use client";

import { ErrorState } from "@/components/ui/ErrorState";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";

export type FailureResult =
  | { status: "rpc_error"; message: string; log?: string }
  | { status: "malformed"; message: string }
  | { status: "invalid_input"; message: string };

export function ReadFailure({ result, onRetry }: { result: FailureResult; onRetry?: () => void }) {
  if (result.status === "rpc_error") {
    return (
      <ErrorState
        type="rpc_error"
        message={result.message}
        details={result.log}
        onRetry={onRetry}
      />
    );
  }
  if (result.status === "malformed") {
    return <ErrorState type="malformed" message={result.message} onRetry={onRetry} />;
  }
  return <ErrorState type="generic" message={result.message} onRetry={onRetry} />;
}

export function NotFoundPanel({
  title,
  description,
  actionLabel,
  onAction,
}: {
  title: string;
  description: string;
  actionLabel?: string;
  onAction?: () => void;
}) {
  return (
    <Card>
      <CardContent className="py-8">
        <h2 className="text-h3 text-mr-text">{title}</h2>
        <p className="mt-2 max-w-prose text-body text-mr-text-muted">{description}</p>
        {actionLabel && onAction ? (
          <Button variant="secondary" size="sm" className="mt-4" onClick={onAction}>
            {actionLabel}
          </Button>
        ) : null}
      </CardContent>
    </Card>
  );
}
