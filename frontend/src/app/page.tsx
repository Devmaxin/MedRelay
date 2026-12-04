import Link from "next/link";
import { ArrowRight, Boxes, ScanLine, Wallet } from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { getGnoConfig } from "@/lib/config/env";

const cards = [
  {
    icon: ScanLine,
    title: "Verify a batch",
    body: "Read a batch record — product, manufacturer, lot, dates, recall history — straight from the chain.",
    href: "/verify",
    cta: "Open verifier",
  },
  {
    icon: Boxes,
    title: "Register a batch",
    body: "A connected manufacturer wallet signs RegisterBatch, then the batch is read back with GetBatchVerification.",
    href: "/register",
    cta: "Open registration",
  },
  {
    icon: Wallet,
    title: "Wallet",
    body: "Adena is the signer, and the app refuses to submit from a wallet on another chain. Reads never need a wallet.",
    href: null,
    cta: "Connect from the header",
  },
];

export default function Home() {
  const config = getGnoConfig();

  return (
    <div className="mx-auto w-full max-w-4xl px-5 py-12">
      <h1 className="text-3xl font-semibold tracking-tight">MedRelay</h1>
      <p className="mt-3 max-w-2xl text-sm text-slate-600 dark:text-slate-300">
        A public read surface over the MedRelay medicine supply-chain realm on Gno. This stage
        ships the frontend foundation: a configuration-driven chain client, a typed read adapter,
        a wallet adapter and one end-to-end screen — batch verification.
      </p>

      <div className="mt-8 grid gap-4 sm:grid-cols-3">
        {cards.map(({ icon: Icon, title, body, href, cta }) => (
          <Card key={title} className="flex flex-col">
            <CardHeader>
              <CardTitle className="flex items-center gap-2">
                <Icon aria-hidden className="size-4 text-emerald-600" />
                {title}
              </CardTitle>
            </CardHeader>
            <CardContent className="flex flex-1 flex-col justify-between gap-4">
              <p className="text-sm text-slate-600 dark:text-slate-300">{body}</p>
              {href ? (
                <Link
                  href={href}
                  className="inline-flex items-center gap-1 text-sm font-medium text-emerald-700 hover:underline dark:text-emerald-400"
                >
                  {cta}
                  <ArrowRight aria-hidden className="size-3.5" />
                </Link>
              ) : (
                <span className="text-xs text-slate-400 dark:text-slate-500">{cta}</span>
              )}
            </CardContent>
          </Card>
        ))}
      </div>

      <p className="mt-8 text-xs text-slate-500 dark:text-slate-400">
        Reading from <span className="font-mono">{config.chainId}</span> ·{" "}
        <span className="font-mono">{config.realmPath}</span>
      </p>
    </div>
  );
}
