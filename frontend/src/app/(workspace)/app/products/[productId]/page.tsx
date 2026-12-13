import type { Metadata } from "next";
import { ProductDetailScreen } from "@/features/workspace/ProductDetailScreen";

interface PageProps {
  params: Promise<{ productId: string }>;
}

export const instant = false;

export async function generateMetadata({ params }: PageProps): Promise<Metadata> {
  const { productId } = await params;
  return {
    title: `Product ${productId} · MedRelay`,
    description: `Product record and batches for ${productId}.`,
  };
}

export default async function ProductDetailPage({ params }: PageProps) {
  const { productId } = await params;
  return <ProductDetailScreen productId={productId} />;
}
