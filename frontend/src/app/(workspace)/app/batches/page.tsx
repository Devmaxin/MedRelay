import type { Metadata } from "next";
import { BatchesScreen } from "@/features/workspace/BatchesScreen";

interface PageProps {
  searchParams: Promise<{ product?: string }>;
}

export const instant = false;

export const metadata: Metadata = {
  title: "Batches · MedRelay",
  description: "Batches registered across your organization's products.",
};

export default async function BatchesPage({ searchParams }: PageProps) {
  const { product } = await searchParams;
  return <BatchesScreen initialProductId={product ?? ""} />;
}
