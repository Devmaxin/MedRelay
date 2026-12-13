import type { Metadata } from "next";
import { WorkspaceDashboardScreen } from "@/features/workspace/WorkspaceDashboardScreen";

// The workspace shell resolves identity from the wallet at runtime.
export const instant = false;

export const metadata: Metadata = {
  title: "Workspace overview · MedRelay",
  description: "Organization workspace overview: custody, transfers, and recalls.",
};

export default function WorkspaceOverviewPage() {
  return <WorkspaceDashboardScreen />;
}
