import type { Metadata } from "next";
import { WorkspaceRecallsScreen } from "@/features/workspace/WorkspaceRecallsScreen";

export const instant = false;

export const metadata: Metadata = {
  title: "Recalls · MedRelay",
  description: "Recalls affecting batches your organization holds or has accepted.",
};

export default function RecallsPage() {
  return <WorkspaceRecallsScreen />;
}
