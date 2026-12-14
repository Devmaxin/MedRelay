import type { Metadata, Viewport } from "next";
import { Geist, Geist_Mono, Sora } from "next/font/google";
import { AdenaWalletProvider } from "@/features/wallet/AdenaWalletProvider";
import { RoleProvider } from "@/features/wallet/RoleProvider";
import { ToastProvider } from "@/components/ui/Toast";
import { getGnoConfig } from "@/lib/config/env";
import "./globals.css";

const geistSans = Geist({
  variable: "--font-geist-sans",
  subsets: ["latin"],
  display: "swap",
});

const geistMono = Geist_Mono({
  variable: "--font-geist-mono",
  subsets: ["latin"],
  display: "swap",
});

const sora = Sora({
  variable: "--font-sora",
  subsets: ["latin"],
  display: "swap",
  weight: ["500", "600", "700"],
});

const gnoConfig = getGnoConfig();

export const metadata: Metadata = {
  title: {
    default: "MedRelay — verifiable pharmaceutical custody on Gno",
    template: "%s · MedRelay",
  },
  description:
    "Verify a medicine batch, follow custody transfers, and coordinate recalls on the Gno.land ledger.",
  other: {
    "gnoconnect:rpc": gnoConfig.rpcUrl,
    "gnoconnect:chainid": gnoConfig.chainId,
    "gnoconnect:txdomains": "auto",
  },
};

export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f7f6f2" },
    { media: "(prefers-color-scheme: dark)", color: "#0a0f14" },
  ],
};

/** Applies the stored theme before first paint so there is no flash. */
const themeScript = `
(function () {
  try {
    var stored = localStorage.getItem('medrelay-theme');
    if (stored === 'light' || stored === 'dark') {
      document.documentElement.setAttribute('data-theme', stored);
    }
  } catch (e) {}
})();
`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html
      lang="en"
      className={`${geistSans.variable} ${geistMono.variable} ${sora.variable} h-full`}
      suppressHydrationWarning
    >
      <head />
      <body className="min-h-full bg-mr-canvas text-mr-text antialiased">
        {/* Theme script must run before paint to avoid flash; place in body to avoid Next.js head script hydration mismatch */}
        <script
          dangerouslySetInnerHTML={{ __html: themeScript }}
          suppressHydrationWarning
        />
        <a href="#main-content" className="skip-link">
          Skip to content
        </a>
        <AdenaWalletProvider chainId={gnoConfig.chainId}>
          <RoleProvider>
            <ToastProvider>{children}</ToastProvider>
          </RoleProvider>
        </AdenaWalletProvider>
      </body>
    </html>
  );
}
