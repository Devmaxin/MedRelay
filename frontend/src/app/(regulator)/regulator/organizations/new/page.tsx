import type { Metadata } from "next";
import { NewOrganizationScreen } from "@/features/regulator/NewOrganizationScreen";

export const instant = false;

export const metadata: Metadata = {
  title: "Register organization · Regulator · MedRelay",
  description: "Create an organization and bind its wallet address.",
};

export default function NewOrganizationPage() {
  return <NewOrganizationScreen />;
}
