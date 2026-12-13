import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { PublicRecallLookup } from "@/features/public/PublicRecallLookup";

export const metadata: Metadata = {
  title: "Recall lookup · MedRelay",
  description: "Find a pharmaceutical recall by recall ID or batch ID on the Gno ledger.",
};

export default function RecallsPage() {
  return (
    <div>
      <PageHeader
        title="Recall lookup"
        description="Find a recall by recall ID or batch ID, and see the batch's public recall history."
      />
      <PublicRecallLookup />
    </div>
  );
}
