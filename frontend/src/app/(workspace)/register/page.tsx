import { BatchRegistrationScreen } from "@/features/blockchain/BatchRegistrationScreen";

export const metadata = { title: "Register a batch · MedRelay" };

// Compatibility route rendered inside the workspace shell (runtime identity).
export const instant = false;

export default function RegisterPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-10">
      <BatchRegistrationScreen />
    </div>
  );
}
