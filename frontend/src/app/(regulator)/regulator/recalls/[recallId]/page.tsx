import type { Metadata } from "next";
import { RegulatorRecallDetailScreen } from "@/features/regulator/RegulatorRecallDetailScreen";

interface PageProps {
  params: Promise<{ recallId: string }>;
}

export const instant = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { recallId } = await params;
  return {
    title: `Recall ${recallId} · Regulator · MedRelay`,
    description: `Recall oversight record, acknowledgements, responses, and audit for ${recallId}.`,
  };
}

export default async function RegulatorRecallDetailPage({ params }: PageProps) {
  const { recallId } = await params;
  return <RegulatorRecallDetailScreen recallId={recallId} />;
}
