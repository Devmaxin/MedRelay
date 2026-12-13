import type { Metadata } from "next";
import { RegulatorTransfersScreen } from "@/features/regulator/RegulatorTransfersScreen";

export const instant = false;

export const metadata: Metadata = {
  title: "Transfers · Regulator · MedRelay",
  description: "Derived transfer oversight assembled from every organization's transfer list.",
};

export default function RegulatorTransfersPage() {
  return <RegulatorTransfersScreen />;
}
