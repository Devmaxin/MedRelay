import { Suspense } from "react";
import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { BatchVerificationScreen } from "@/features/verification/BatchVerificationScreen";
import { VerifyBatchRedirect } from "@/features/verification/VerifyBatchRedirect";

export const metadata: Metadata = {
  title: "Verify a batch · MedRelay",
  description: "Look up a medicine batch record on the Gno ledger.",
};

export default function VerifyPage() {
  return (
    <div>
      <PageHeader
        title="Verify a batch"
        description="Enter a batch ID to read its public record: product, manufacturer, lot number, manufacture and expiry dates, and any recall history."
      />
      <Suspense fallback={null}>
        <VerifyBatchRedirect />
        <BatchVerificationScreen />
      </Suspense>
    </div>
  );
}
