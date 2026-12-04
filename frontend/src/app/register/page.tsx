import { BatchRegistrationScreen } from "@/features/blockchain/BatchRegistrationScreen";

export const metadata = { title: "Register a batch · MedRelay" };

export default function RegisterPage() {
  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-10">
      <BatchRegistrationScreen />
    </div>
  );
}
