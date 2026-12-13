import type { Metadata } from "next";
import { AdenaWalletProvider } from "@/features/wallet/AdenaWalletProvider";
import { RoleProvider } from "@/features/wallet/RoleProvider";
import { ToastProvider } from "@/components/ui/Toast";
import { getGnoConfig } from "@/lib/config/env";
import "./globals.css";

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

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" className="h-full antialiased">
      <body className="min-h-full bg-mr-canvas text-mr-text antialiased">
        <AdenaWalletProvider chainId={gnoConfig.chainId}>
          <RoleProvider>
            <ToastProvider>
              {children}
            </ToastProvider>
          </RoleProvider>
        </AdenaWalletProvider>
      </body>
    </html>
  );
}