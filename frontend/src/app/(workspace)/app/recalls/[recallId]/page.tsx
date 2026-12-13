import type { Metadata } from "next";
import { WorkspaceRecallDetailScreen } from "@/features/workspace/WorkspaceRecallDetailScreen";

interface PageProps {
  params: Promise<{ recallId: string }>;
}

export const instant = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { recallId } = await params;
  return {
    title: `Recall ${recallId} · MedRelay`,
    description: `Recall facts, acknowledgement, and disposition response for ${recallId}.`,
  };
}

export default async function RecallDetailPage({ params }: PageProps) {
  const { recallId } = await params;
  return <WorkspaceRecallDetailScreen recallId={recallId} />;
}
