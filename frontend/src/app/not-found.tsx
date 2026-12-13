"use client";

import Link from "next/link";
import { Search, Home, RotateCcw } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "@/components/ui/button";

interface NotFoundProps {
  url?: string;
}

export default function NotFound({ url }: NotFoundProps) {
  const isVerify = typeof window !== "undefined" && window.location.pathname.startsWith("/verify");
  const isWorkspace = typeof window !== "undefined" && window.location.pathname.startsWith("/app");
  const isRegulator = typeof window !== "undefined" && window.location.pathname.startsWith("/regulator");

  return (
    <div className="min-h-[60vh] flex items-center justify-center px-4">
      <div className="max-w-md text-center px-4">
        <div className="w-16 h-16 rounded-full bg-mr-surface-subtle flex items-center justify-center mx-auto mb-6">
          <svg className="w-8 h-8 text-mr-text-muted" fill="none" stroke="currentColor" viewBox="0 0 24 24">
            <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9.172 16.172a4 4 0 015.656 0M9 10h.01M15 10h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" />
          </svg>
        </div>
        <h1 className="text-h1 text-mr-text mb-2">Record not found</h1>
        <p className="text-body text-mr-text-muted mb-6">
          No record with ID <code className="font-mono bg-mr-surface-subtle px-1.5 py-0.5 rounded">{url || "unknown"}</code> exists on this chain.
        </p>
        <div className="flex flex-col sm:flex-row gap-3 justify-center">
          {(() => {
            if (isVerify) {
              return <Link href="/verify" className="w-full sm:w-auto"><Button>Search another batch</Button></Link>;
            }
            if (isRegulator) {
              return <Link href="/regulator" className="w-full sm:w-auto"><Button variant="secondary">Regulator overview</Button></Link>;
            }
            return <Link href="/" className="w-full sm:w-auto"><Button variant="secondary">Public site</Button></Link>;
          })()}
          <Button variant="secondary" onClick={() => window.history.back()}>
            <svg className="h-4 w-4 mr-2" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M10 19l-7-7m0 0l7-7m-7 7h18" />
            </svg>
            Go back
          </Button>
        </div>
        <p className="mt-6 text-sm text-mr-text-muted">
          The realm returned a &quot;not found&quot; response. This means the ID does not exist on this chain.
        </p>
      </div>
    </div>
  );
}