import type { Metadata } from "next";
import { WorkspaceTransferDetailScreen } from "@/features/workspace/WorkspaceTransferDetailScreen";

interface PageProps {
  params: Promise<{ transferId: string }>;
}

export const instant = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { transferId } = await params;
  return {
    title: `Transfer ${transferId} · MedRelay`,
    description: `Custody transfer record ${transferId}.`,
  };
}

export default async function TransferDetailPage({ params }: PageProps) {
  const { transferId } = await params;
  return <WorkspaceTransferDetailScreen transferId={transferId} />;
}
