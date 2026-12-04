import { Suspense } from "react";
import type { Metadata } from "next";
import { BatchVerificationScreen } from "@/features/verification/BatchVerificationScreen";

export const metadata: Metadata = {
  title: "Verify a batch · MedRelay",
  description: "Look up a medicine batch record on the Gno ledger.",
};

export default function VerifyPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-10">
      <div className="mb-8">
        <h1 className="text-2xl font-semibold tracking-tight text-slate-900 dark:text-slate-100">
          Batch verification
        </h1>
        <p className="mt-2 text-sm text-slate-600 dark:text-slate-300">
          Enter a batch ID to read its public record: product, manufacturer, lot number,
          manufacture and expiry dates, and any recall history.
        </p>
      </div>
      <Suspense fallback={null}>
        <BatchVerificationScreen />
      </Suspense>
    </div>
  );
}
