import type { Metadata } from "next";
import { RegulatorOverviewScreen } from "@/features/regulator/RegulatorOverviewScreen";

// The regulator shell resolves identity from the wallet at runtime.
export const instant = false;

export const metadata: Metadata = {
  title: "Regulator overview · MedRelay",
  description: "Organization status, derived recall coverage, and derived transfer oversight.",
};

export default function RegulatorOverviewPage() {
  return <RegulatorOverviewScreen />;
}
