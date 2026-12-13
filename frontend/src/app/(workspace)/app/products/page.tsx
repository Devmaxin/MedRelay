import type { Metadata } from "next";
import { ProductsScreen } from "@/features/workspace/ProductsScreen";

export const instant = false;

export const metadata: Metadata = {
  title: "Products · MedRelay",
  description: "Products registered by your organization.",
};

export default function ProductsPage() {
  return <ProductsScreen />;
}
