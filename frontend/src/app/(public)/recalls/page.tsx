import type { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { PublicRecallLookup } from "@/features/public/PublicRecallLookup";

export const metadata: Metadata = {
  title: "Recall lookup",
  description: "Find a pharmaceutical recall by recall ID or batch ID on the Gno ledger.",
};

export default function RecallsPage() {
  return (
    <div className="container-public-content py-12 sm:py-16">
      <PageHeader
        title="Check whether a batch is under recall."
        description="Search by recall ID or batch ID. The realm has no global recall directory, so a lookup needs an identifier — or a bounded scan that is clearly labelled as partial."
      />
      <PublicRecallLookup />
    </div>
  );
}
