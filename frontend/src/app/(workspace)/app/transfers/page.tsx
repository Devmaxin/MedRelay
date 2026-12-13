import type { Metadata } from "next";
import { WorkspaceTransfersScreen } from "@/features/workspace/WorkspaceTransfersScreen";

export const instant = false;

export const metadata: Metadata = {
  title: "Transfers · MedRelay",
  description: "Incoming and outgoing custody transfers for your organization.",
};

export default function TransfersPage() {
  return <WorkspaceTransfersScreen />;
}
