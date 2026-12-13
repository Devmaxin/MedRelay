import type { Metadata } from "next";
import { InventoryScreen } from "@/features/workspace/InventoryScreen";

export const instant = false;

export const metadata: Metadata = {
  title: "Inventory · MedRelay",
  description: "Recorded custody by batch for your organization.",
};

export default function InventoryPage() {
  return <InventoryScreen />;
}
