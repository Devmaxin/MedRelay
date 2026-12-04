import type { Metadata } from "next";
import Link from "next/link";
import { AdenaWalletProvider } from "@/features/wallet/AdenaWalletProvider";
import { ConnectWalletButton } from "@/features/wallet/ConnectWalletButton";
import { getGnoConfig } from "@/lib/config/env";
import "./globals.css";

const gnoConfig = getGnoConfig();

export const metadata: Metadata = {
  title: "MedRelay",
  description: "Public verification of medicine batch records on the Gno ledger.",
  other: {
    // GnoConnect: lets clients that speak it discover this app's node and realm.
    // `auto` adds the origin this page is served from to the allowed TX domains.
    "gnoconnect:rpc": gnoConfig.rpcUrl,
    "gnoconnect:chainid": gnoConfig.chainId,
    "gnoconnect:txdomains": "auto",
  },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full flex flex-col bg-slate-50 text-slate-900 dark:bg-slate-950 dark:text-slate-100">
        <AdenaWalletProvider chainId={gnoConfig.chainId}>
          <header className="border-b border-slate-200 bg-white dark:border-slate-800 dark:bg-slate-900">
            <div className="mx-auto flex w-full max-w-4xl items-center justify-between gap-4 px-5 py-3">
              <div className="flex items-center gap-6">
                <Link href="/" className="text-sm font-semibold tracking-tight">
                  MedRelay
                </Link>
                <nav className="flex items-center gap-4 text-sm">
                  <Link href="/verify" className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
                    Verify a batch
                  </Link>
                  <Link href="/register" className="text-slate-600 hover:text-slate-900 dark:text-slate-300 dark:hover:text-white">
                    Register a batch
                  </Link>
                </nav>
              </div>
              <ConnectWalletButton />
            </div>
          </header>

          <main className="flex-1">{children}</main>
        </AdenaWalletProvider>

        <footer className="border-t border-slate-200 dark:border-slate-800">
          <div className="mx-auto w-full max-w-4xl px-5 py-4 text-xs text-slate-500 dark:text-slate-400">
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
      </body>
    </html>
  );
}
