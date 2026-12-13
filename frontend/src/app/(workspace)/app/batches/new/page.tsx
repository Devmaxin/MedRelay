import type { Metadata } from "next";
import { NewBatchScreen } from "@/features/workspace/NewBatchScreen";

export const instant = false;

export const metadata: Metadata = {
  title: "Register batch · MedRelay",
  description: "Register a batch and seed its initial inventory.",
};

export default function NewBatchPage() {
  return <NewBatchScreen />;
}
