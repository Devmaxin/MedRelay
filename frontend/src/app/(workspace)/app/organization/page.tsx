import type { Metadata } from "next";
import { OrgProfileScreen } from "@/features/workspace/OrgProfileScreen";

export const instant = false;

export const metadata: Metadata = {
  title: "Organization · MedRelay",
  description: "Your organization's on-chain identity and status.",
};

export default function OrganizationPage() {
  return <OrgProfileScreen />;
}
