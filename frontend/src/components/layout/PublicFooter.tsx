import Link from "next/link";
import { Code2, ArrowUpRight } from "lucide-react";
import { Logo } from "./Logo";
import { getGnoConfig } from "@/lib/config/env";

type FooterLink = { href: string; label: string; external?: boolean };

const columns: { title: string; links: FooterLink[] }[] = [
  {
    title: "Product",
    links: [
      { href: "/verify", label: "Verify a batch" },
      { href: "/recalls", label: "Recall lookup" },
      { href: "/how-it-works", label: "How it works" },
      { href: "/about", label: "About MedRelay" },
    ],
  },
  {
    title: "Network",
    links: [
      { href: "https://gno.land", label: "Gno.land", external: true },
      { href: "https://github.com/Devmaxin/MedRelay", label: "Source repository", external: true },
      { href: "https://adena.app", label: "Adena wallet", external: true },
    ],
  },
];

export function PublicFooter() {
  const config = getGnoConfig();

  return (
    <footer className="mt-auto border-t border-mr-border bg-mr-surface">
      <div className="container-public-content py-14">
        <div className="grid gap-10 md:grid-cols-[1.4fr_1fr_1fr]">
          <div>
            <Logo />
            <p className="mt-4 max-w-xs text-[13.5px] leading-relaxed text-mr-text-muted">
              Public, permanent records of pharmaceutical batch registration, custody and
              recall coordination on Gno.land.
            </p>
            <a
              href="https://github.com/Devmaxin/MedRelay"
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex items-center gap-2 text-[13px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
            >
              <Code2 className="h-4 w-4" aria-hidden="true" />
              Devmaxin/MedRelay
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </a>
          </div>

          {columns.map((column) => (
            <div key={column.title}>
              <h2 className="text-caption text-mr-text-subtle">{column.title}</h2>
              <ul className="mt-4 space-y-2.5">
                {column.links.map((link) => (
                  <li key={link.href}>
                    {link.external ? (
                      <a
                        href={link.href}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="text-[13.5px] text-mr-text-muted transition-colors hover:text-mr-text"
                      >
                        {link.label}
                      </a>
                    ) : (
                      <Link
                        href={link.href}
                        className="text-[13.5px] text-mr-text-muted transition-colors hover:text-mr-text"
                      >
                        {link.label}
                      </Link>
                    )}
                  </li>
                ))}
              </ul>
            </div>
          ))}
        </div>

        <div className="mt-12 flex flex-col gap-5 border-t border-mr-border pt-6 lg:flex-row lg:items-center lg:justify-between">
          <div className="flex flex-wrap items-center gap-x-6 gap-y-2 text-[12px] text-mr-text-subtle">
            <span className="inline-flex items-center gap-2">
              <span className="h-1.5 w-1.5 rounded-full bg-mr-success" aria-hidden="true" />
              Chain <span className="font-mono text-mr-text-muted">{config.chainId}</span>
            </span>
            <span className="break-all font-mono text-mr-text-muted">{config.realmPath}</span>
          </div>
          <div className="flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-mr-text-subtle">
            <Link href="/about#transparency" className="hover:text-mr-text">
              Transparency and limits
            </Link>
            <span aria-hidden="true">·</span>
            <span>MIT licensed</span>
            <span aria-hidden="true">·</span>
            <span>Gnome Tavern Hackathon</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
