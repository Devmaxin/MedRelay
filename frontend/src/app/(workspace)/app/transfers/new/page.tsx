import type { Metadata } from "next";
import { NewTransferScreen } from "@/features/workspace/NewTransferScreen";

interface PageProps {
  searchParams: Promise<{ batch?: string }>;
}

export const instant = false;

export const metadata: Metadata = {
  title: "New transfer · MedRelay",
  description: "Reserve units and offer them to another active organization.",
};

export default async function NewTransferPage({ searchParams }: PageProps) {
  const { batch } = await searchParams;
  return <NewTransferScreen initialBatchId={batch ?? ""} />;
}
