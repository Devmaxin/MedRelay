import type { Metadata } from "next";
import { RegulatorRecallsScreen } from "@/features/regulator/RegulatorRecallsScreen";

export const instant = false;

export const metadata: Metadata = {
  title: "Recalls · Regulator · MedRelay",
  description: "Direct recall and batch lookup, plus a derived list of known recalls.",
};

export default function RegulatorRecallsPage() {
  return <RegulatorRecallsScreen />;
}
