import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { BatchVerificationScreen } from "@/features/verification/BatchVerificationScreen";
import { VerifyBatchRedirect } from "@/features/verification/VerifyBatchRedirect";

export const metadata: Metadata = {
  title: "Verify a batch",
  description: "Look up a medicine batch record on the Gno ledger.",
};

export default function VerifyPage() {
  return (
    <div className="container-public-content py-12 sm:py-16">
      <PageHeader
        title="Read a batch record, not a promise."
        description="Enter a batch ID to read the record the realm returns: product, manufacturer, lot, dates, quantity and recall history. Public reads need no wallet."
      />
      <Suspense fallback={null}>
        <VerifyBatchRedirect />
        <BatchVerificationScreen />
      </Suspense>
    </div>
  );
}
