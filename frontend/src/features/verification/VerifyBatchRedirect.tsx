"use client";

import { useEffect } from "react";
import { useRouter, useSearchParams } from "next/navigation";

/**
 * Canonicalise `/verify?batch=<id>` to `/verify/<id>` so links are stable and
 * shareable. The search form still works for users who start from a query.
 */
export function VerifyBatchRedirect() {
  const router = useRouter();
  const searchParams = useSearchParams();
  const batchId = searchParams.get("batch")?.trim();

  useEffect(() => {
    if (batchId) {
      router.replace(`/verify/${encodeURIComponent(batchId)}`);
    }
  }, [batchId, router]);

  return null;
}
