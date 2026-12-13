import { Suspense } from "react";
import type { Metadata } from "next";
import { PublicHeader } from "@/components/layout/PublicHeader";
import { getGnoConfig } from "@/lib/config/env";

const gnoConfig = getGnoConfig();

export const metadata: Metadata = {
  title: "MedRelay",
  description: "Public verification of medicine batch records on the Gno ledger.",
  other: {
    "gnoconnect:rpc": gnoConfig.rpcUrl,
    "gnoconnect:chainid": gnoConfig.chainId,
    "gnoconnect:txdomains": "auto",
  },
};

export default function PublicLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="min-h-screen bg-mr-canvas flex flex-col">
      <Suspense
        fallback={
          <header className="h-16 border-b border-mr-border bg-mr-surface" aria-hidden="true" />
        }
      >
        <PublicHeader />
      </Suspense>
      <main className="flex-1 mx-auto w-full max-w-public-content px-4 sm:px-6 py-8">
        {children}
      </main>
      <footer className="border-t border-mr-border bg-mr-surface">
        <div className="mx-auto max-w-public-content px-4 sm:px-6 py-4 text-xs text-mr-text-muted">
          <p>
            Chain <span className="font-mono">{gnoConfig.chainId}</span> · realm{" "}
            <span className="font-mono">{gnoConfig.realmPath}</span>
          </p>
          <p className="mt-1">
            Ledger records show what was registered on-chain. They are not a guarantee that a
            physical package is authentic or safe.
          </p>
        </div>
      </footer>
    </div>
  );
}
