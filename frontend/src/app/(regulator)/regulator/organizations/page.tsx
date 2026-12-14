import type { Metadata } from "next";
import { RegulatorOrganizationsScreen } from "@/features/regulator/RegulatorOrganizationsScreen";

export const instant = false;

export const metadata: Metadata = {
  title: "Organizations · Regulator",
  description: "Approve, suspend, and reactivate registered organizations.",
};

export default function RegulatorOrganizationsPage() {
  return <RegulatorOrganizationsScreen />;
}
