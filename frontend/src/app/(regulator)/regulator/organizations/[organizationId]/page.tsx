import type { Metadata } from "next";
import { RegulatorOrganizationDetailScreen } from "@/features/regulator/RegulatorOrganizationDetailScreen";

interface PageProps {
  params: Promise<{ organizationId: string }>;
}

export const instant = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { organizationId } = await params;
  return {
    title: `Organization ${organizationId} · Regulator · MedRelay`,
    description: `Organization record, products, inventory, transfers, and recalls for ${organizationId}.`,
  };
}

export default async function RegulatorOrganizationDetailPage({ params }: PageProps) {
  const { organizationId } = await params;
  return <RegulatorOrganizationDetailScreen organizationId={organizationId} />;
}
