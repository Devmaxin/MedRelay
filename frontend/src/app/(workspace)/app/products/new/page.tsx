import type { Metadata } from "next";
import { NewProductScreen } from "@/features/workspace/NewProductScreen";

export const instant = false;

export const metadata: Metadata = {
  title: "Register product",
  description: "Register a product owned by your manufacturer organization.",
};

export default function NewProductPage() {
  return <NewProductScreen />;
}
