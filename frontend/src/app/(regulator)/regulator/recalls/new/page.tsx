import type { Metadata } from "next";
import { NewRecallScreen } from "@/features/regulator/NewRecallScreen";

export const instant = false;

export const metadata: Metadata = {
  title: "Issue recall · Regulator · MedRelay",
  description: "Put a batch under an active recall.",
};

export default function NewRecallPage() {
  return <NewRecallScreen />;
}
