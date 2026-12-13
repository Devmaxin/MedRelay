import { Suspense } from "react";
import type { Metadata } from "next";
import { Breadcrumbs } from "@/components/layout/Breadcrumbs";
import { BatchVerificationScreen } from "@/features/verification/BatchVerificationScreen";

interface PageProps {
  params: Promise<{ batchId: string }>;
}

// The public shell reads runtime URL and wallet data; opt this dynamic route
// into blocking rendering instead of prerendering it at build time.
export const instant = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { batchId } = await params;
  return {
    title: `Batch ${batchId} · MedRelay`,
    description: `Public verification record for batch ${batchId}.`,
  };
}

export default async function VerifyBatchPage({ params }: PageProps) {
  const { batchId } = await params;

  return (
    <div>
      <Breadcrumbs items={[{ label: "Verify", href: "/verify" }, { label: batchId }]} />
      <div className="mt-6">
        <Suspense fallback={<div className="h-96 animate-pulse rounded-xl bg-mr-surface-subtle" />}>
          <BatchVerificationScreen initialBatchId={batchId} />
        </Suspense>
      </div>
    </div>
  );
}
