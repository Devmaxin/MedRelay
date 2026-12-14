import { BatchRegistrationScreen } from "@/features/blockchain/BatchRegistrationScreen";

export const metadata = { title: "Register a batch" };

// Compatibility route rendered inside the workspace shell (runtime identity).
export const instant = false;

export default function RegisterPage() {
  return <BatchRegistrationScreen />;
}
