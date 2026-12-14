import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowRight,
  Boxes,
  Database,
  Eye,
  Lock,
  ShieldAlert,
  Users,
} from "lucide-react";
import { LifecycleDemo } from "@/features/public/LifecycleDemo";
import { lifecycleStages } from "@/features/public/lifecycle";

export const metadata: Metadata = {
  title: "How it works",
  description:
    "The MedRelay lifecycle: organization onboarding, batch registration, custody transfer, verification and recall oversight on Gno.land.",
};

const provenance = [
  {
    icon: Database,
    label: "Ledger fact",
    body: "A value stored by a transaction and read back from the realm — a batch lot number, a transfer status, a wallet binding.",
  },
  {
    icon: Eye,
    label: "Realm-computed",
    body: "A value the realm derives at write or read time, such as an expiry flag or a recall's active state.",
  },
  {
    icon: Users,
    label: "Self-reported",
    body: "A claim submitted by an organization. Quarantine, dispensing, damage and returns are reported, not verified.",
  },
  {
    icon: Lock,
    label: "Outside the ledger",
    body: "Whether a physical package is genuine, unaltered or safe. A matching record is evidence of a write, not of the box.",
  },
];

const limits = [
  {
    title: "A record is not a physical proof",
    body: "The ledger shows what was registered for a batch ID. It cannot confirm that a package in your hand is genuine, unaltered, or stored correctly.",
  },
  {
    title: "Recall dispositions are self-reported",
    body: "Quarantined, dispensed, damaged and returned quantities are claims made by organizations. The realm stores them without verifying the physical outcome.",
  },
  {
    title: "There is no global index",
    body: "The realm exposes no global recall, transfer or batch directory. Discovery requires an identifier or a bounded traversal that the interface labels as partial.",
  },
  {
    title: "A wallet is not a person",
    body: "Controlling a wallet proves control of an address. It does not establish a real-world identity, and the realm binds one wallet to one organization permanently.",
  },
];

export default function HowItWorksPage() {
  return (
    <div className="container-public-content py-12 sm:py-16">
      <header className="max-w-3xl">
        <h1 className="text-hero text-balance text-mr-text">
          How a batch moves, and how anyone can check it.
        </h1>
        <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-mr-text-muted">
          Nine stages connect a regulator, a manufacturer, a distributor and the public. Each
          stage has one actor, one write, and a public record that survives it. Nothing in the
          interface grants a permission the realm does not enforce.
        </p>
        <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3 text-[13.5px]">
          <Link
            href="/verify"
            className="inline-flex items-center gap-1.5 font-medium text-mr-text transition-colors hover:text-mr-brand-text"
          >
            Verify a batch
            <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
          </Link>
          <Link href="/about#transparency" className="text-mr-text-muted hover:text-mr-text">
            Read the limits
          </Link>
        </div>
      </header>

      <section className="mt-12" aria-labelledby="walkthrough">
        <div className="flex flex-wrap items-baseline justify-between gap-3">
          <h2 id="walkthrough" className="text-[20px] font-medium tracking-[-0.015em] text-mr-text">
            Walk the lifecycle
          </h2>
          <span className="text-[12px] text-mr-text-subtle">
            Simulated records · not live chain transactions
          </span>
        </div>
        <div className="mt-5">
          <LifecycleDemo />
        </div>
      </section>

      <section className="mt-16" aria-labelledby="stages">
        <div className="max-w-2xl">
          <h2 id="stages" className="text-h1 text-balance text-mr-text">
            Every write leaves a public trace.
          </h2>
        </div>

        <div className="mt-9 divide-y divide-mr-border border-y border-mr-border">
          {lifecycleStages.map((stage) => (
            <article key={stage.id} className="grid gap-5 py-8 md:grid-cols-[64px_1fr_1.1fr] md:gap-10">
              <div>
                <p className="font-mono text-[13px] text-mr-text-subtle">
                  {String(stage.id).padStart(2, "0")}
                </p>
                <p className="mt-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-mr-text-muted">
                  {stage.actor}
                </p>
              </div>
              <div>
                <h3 className="text-[19px] font-medium leading-snug tracking-[-0.015em] text-mr-text">
                  {stage.title}
                </h3>
                <p className="mt-2 max-w-md text-[13.5px] leading-relaxed text-mr-text-muted">
                  {stage.summary}
                </p>
              </div>
              <dl className="space-y-3 self-start rounded-lg bg-mr-surface-subtle/60 px-4 py-4">
                <div>
                  <dt className="text-caption text-mr-text-subtle">Function</dt>
                  <dd className="mt-0.5 font-mono text-[12px] text-mr-text">{stage.action}</dd>
                </div>
                <div>
                  <dt className="text-caption text-mr-text-subtle">What changes</dt>
                  <dd className="mt-0.5 text-[12.5px] leading-relaxed text-mr-text-muted">
                    {stage.ledger}
                  </dd>
                </div>
                <div>
                  <dt className="text-caption text-mr-text-subtle">Publicly verifiable</dt>
                  <dd className="mt-0.5 text-[12.5px] leading-relaxed text-mr-text-muted">
                    {stage.verifiable}
                  </dd>
                </div>
              </dl>
            </article>
          ))}
        </div>
      </section>

      <section className="mt-16" aria-labelledby="provenance">
        <div className="max-w-2xl">
          <h2 id="provenance" className="text-h1 text-balance text-mr-text">
            Four kinds of data, never blurred together.
          </h2>
          <p className="mt-3 text-[14.5px] leading-relaxed text-mr-text-muted">
            Every value in the interface belongs to one of these layers. The labels are part of
            the product, so a reader can tell a ledger fact from a manufacturer claim.
          </p>
        </div>

        <dl className="mt-9 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {provenance.map((item) => {
            const Icon = item.icon;
            return (
              <div key={item.label} className="flex gap-4">
                <span className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-mr-surface-subtle text-mr-text-muted">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <div>
                  <dt className="text-[14px] font-medium text-mr-text">{item.label}</dt>
                  <dd className="mt-1 text-[13px] leading-relaxed text-mr-text-muted">{item.body}</dd>
                </div>
              </div>
            );
          })}
        </dl>
      </section>

      <section className="mt-16 rounded-2xl border border-mr-border bg-mr-surface px-6 py-8 sm:px-9" aria-labelledby="limits">
        <div className="flex items-start gap-3">
          <ShieldAlert className="mt-0.5 h-5 w-5 flex-none text-mr-warning" aria-hidden="true" />
          <div>
            <h2 id="limits" className="text-[20px] font-medium tracking-[-0.015em] text-mr-text">
              What the ledger cannot establish
            </h2>
            <p className="mt-1.5 max-w-2xl text-[13.5px] leading-relaxed text-mr-text-muted">
              These limits are not fine print. They decide how a record should be used.
            </p>
          </div>
        </div>

        <dl className="mt-7 grid gap-x-10 gap-y-6 sm:grid-cols-2">
          {limits.map((limit) => (
            <div key={limit.title} className="border-t border-mr-border pt-4">
              <dt className="text-[13.5px] font-medium text-mr-text">{limit.title}</dt>
              <dd className="mt-1.5 text-[13px] leading-relaxed text-mr-text-muted">{limit.body}</dd>
            </div>
          ))}
        </dl>

        <Link
          href="/about#transparency"
          className="mt-7 inline-flex items-center gap-1.5 text-[13px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
        >
          <Boxes className="h-4 w-4" aria-hidden="true" />
          The full transparency model
        </Link>
      </section>
    </div>
  );
}
