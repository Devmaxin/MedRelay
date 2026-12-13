import type { Metadata } from "next";
import { LandingScreen } from "@/features/public/LandingScreen";

export const metadata: Metadata = {
  title: "MedRelay · Transparent pharmaceutical custody and recalls on Gno",
  description:
    "Verify a medicine batch, follow custody transfers, and coordinate recalls on the Gno.land ledger.",
};

export default function HomePage() {
  return <LandingScreen />;
}
