import type { Metadata } from "next";
import { RegulatorTransferDetailScreen } from "@/features/regulator/RegulatorTransferDetailScreen";

interface PageProps {
  params: Promise<{ transferId: string }>;
}

export const instant = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { transferId } = await params;
  return {
    title: `Transfer ${transferId} · Regulator · MedRelay`,
    description: `Transfer record, custody positions, audit trail, and recall resolution for ${transferId}.`,
  };
}

export default async function RegulatorTransferDetailPage({ params }: PageProps) {
  const { transferId } = await params;
  return <RegulatorTransferDetailScreen transferId={transferId} />;
}
