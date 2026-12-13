import type { Metadata } from "next";
import { BatchDetailScreen } from "@/features/workspace/BatchDetailScreen";

interface PageProps {
  params: Promise<{ batchId: string }>;
}

export const instant = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { batchId } = await params;
  return {
    title: `Batch ${batchId} · MedRelay`,
    description: `Batch record, recall history, and your custody for ${batchId}.`,
  };
}

export default async function BatchDetailPage({ params }: PageProps) {
  const { batchId } = await params;
  return <BatchDetailScreen batchId={batchId} />;
}
