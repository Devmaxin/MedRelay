"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  ArrowUpRight,
  BadgeCheck,
  Boxes,
  ClipboardCheck,
  Factory,
  Hospital,
  ScanLine,
  ShieldAlert,
  ShieldCheck,
  Truck,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { LifecycleDemo } from "./LifecycleDemo";

const capabilities = [
  {
    number: "01",
    title: "Batch registration and verification",
    body: "A manufacturer registers a product and a batch. The lot, dates and quantity become a permanent public record that anyone can read without a wallet.",
    points: ["Product identity", "Lot and expiry", "Initial quantity"],
  },
  {
    number: "02",
    title: "Custody transfer and inventory tracking",
    body: "Units move only when the recipient accepts. Each transfer reserves quantity, then releases it on acceptance, so both sides always agree on what they hold.",
    points: ["Reserved vs available", "Recipient acceptance", "Audit per transfer"],
  },
  {
    number: "03",
    title: "Recall coordination and oversight",
    body: "The regulator flags a batch, affected organizations acknowledge and report disposition, and oversight shows what was reported against what was recorded.",
    points: ["Severity and reason", "Acknowledgements", "Self-reported disposition"],
  },
];

const roles = [
  {
    icon: Factory,
    name: "Manufacturer",
    responsibility: "Defines products and creates the batches that enter the supply chain.",
    actions: "Register products · Create batches · Initiate transfers",
  },
  {
    icon: Truck,
    name: "Distributor",
    responsibility: "Takes custody, forwards units and answers recall obligations.",
    actions: "Accept or reject transfers · Forward custody · Report disposition",
  },
  {
    icon: Hospital,
    name: "Pharmacy / hospital",
    responsibility: "Receives units and verifies what is on the ledger before dispensing.",
    actions: "Verify batches · Accept custody · Acknowledge recalls",
  },
  {
    icon: ShieldCheck,
    name: "Regulator",
    responsibility: "Binds organizations to wallets, approves them and issues recalls.",
    actions: "Register organizations · Approve · Issue recalls · Oversee",
  },
];

const limits = [
  "Records prove what a wallet wrote, and when. They do not prove who is behind that wallet.",
  "Wallet ownership does not establish a real-world organizational identity.",
  "On-chain registration does not authenticate physical packaging or contents.",
  "Physical quarantine and disposition are self-reported by organizations.",
  "No patient health information is stored on-chain.",
];

export function LandingScreen() {
  const router = useRouter();
  const [batchId, setBatchId] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = batchId.trim();
    if (!id) return;
    router.push(`/verify/${encodeURIComponent(id)}`);
  }

  return (
    <div>
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-mr-border">
        <div
          className="pointer-events-none absolute inset-0 -z-10"
          style={{
            background:
              "radial-gradient(60% 60% at 78% 8%, color-mix(in oklab, var(--mr-brand) 9%, transparent), transparent 70%)",
          }}
          aria-hidden="true"
        />
        <div className="container-public-content grid gap-14 py-16 lg:grid-cols-[1.12fr_0.88fr] lg:items-center lg:py-24">
          <div className="animate-fade-up">
            <h1 className="max-w-3xl text-display text-balance text-mr-text">
              Every batch has a history.
              <span className="block text-mr-text-muted">Make that history verifiable.</span>
            </h1>

            <p className="mt-6 max-w-xl text-[16px] leading-relaxed text-mr-text-muted">
              MedRelay records pharmaceutical batch registration, custody transfers and recall
              coordination on Gno.land — so a pharmacy, auditor or regulator can check the record
              instead of trusting a chain of emails.
            </p>

            <form onSubmit={onSubmit} className="mt-9 max-w-xl">
              <label
                htmlFor="hero-batch"
                className="mb-2 block text-[12px] font-semibold uppercase tracking-[0.08em] text-mr-text-subtle"
              >
                Look up a batch
              </label>
              <div className="flex flex-col gap-2 sm:flex-row">
                <div className="relative flex-1">
                  <ScanLine
                    className="pointer-events-none absolute left-4 top-1/2 h-[18px] w-[18px] -translate-y-1/2 text-mr-text-subtle"
                    aria-hidden="true"
                  />
                  <input
                    id="hero-batch"
                    name="batchId"
                    value={batchId}
                    onChange={(event) => setBatchId(event.target.value)}
                    placeholder="demo-batch-001"
                    autoComplete="off"
                    spellCheck={false}
                    className="h-12 w-full rounded-lg border border-mr-border bg-mr-surface pl-11 pr-4 font-mono text-[14px] text-mr-text placeholder:text-mr-text-subtle focus:border-mr-focus focus:outline-none focus:ring-2 focus:ring-mr-focus/25"
                  />
                </div>
                <Button type="submit" size="lg" disabled={batchId.trim().length === 0} className="h-12 px-6">
                  Verify a batch
                  <ArrowRight className="h-4 w-4" aria-hidden="true" />
                </Button>
              </div>
            </form>

            <div className="mt-5 flex flex-wrap items-center gap-x-6 gap-y-2 text-[13.5px]">
              <a
                href="#lifecycle"
                className="inline-flex items-center gap-1.5 font-medium text-mr-text transition-colors hover:text-mr-brand-text"
              >
                Explore the lifecycle
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </a>
              <Link
                href="/recalls"
                className="text-mr-text-muted transition-colors hover:text-mr-text"
              >
                Recall lookup
              </Link>
              <span className="text-mr-text-subtle">No wallet needed to read.</span>
            </div>
          </div>

          <div className="animate-fade-up lg:pl-4" style={{ animationDelay: "80ms" }}>
            <BatchRecordPreview />
          </div>
        </div>
      </section>

      {/* Lifecycle */}
      <section id="lifecycle" className="section border-b border-mr-border">
        <div className="container-public-content">
          <div className="flex flex-col gap-6 lg:flex-row lg:items-end lg:justify-between">
            <div className="max-w-2xl">
              <h2 className="text-h1 text-balance text-mr-text">
                Nine stages, from registration to recall oversight.
              </h2>
              <p className="mt-3 text-[15px] leading-relaxed text-mr-text-muted">
                Step through the whole model. Each stage shows who acts, what is written, what
                changes on the ledger, who can act next, and what the public can verify.
              </p>
            </div>
            <Link
              href="/how-it-works"
              className="inline-flex items-center gap-1.5 text-[13.5px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
            >
              Read the full model
              <ArrowUpRight className="h-4 w-4" aria-hidden="true" />
            </Link>
          </div>

          <div className="mt-9">
            <LifecycleDemo />
          </div>
        </div>
      </section>

      {/* Capabilities */}
      <section className="section border-b border-mr-border">
        <div className="container-public-content">
          <div className="max-w-2xl">
            <h2 className="text-h1 text-balance text-mr-text">
              Three capabilities, one record.
            </h2>
          </div>

          <div className="mt-10 divide-y divide-mr-border border-y border-mr-border">
            {capabilities.map((capability) => (
              <div
                key={capability.number}
                className="grid gap-5 py-9 md:grid-cols-[72px_1fr_1fr] md:gap-10"
              >
                <span className="font-mono text-[13px] text-mr-text-subtle">{capability.number}</span>
                <h3 className="max-w-sm text-[20px] font-medium leading-snug tracking-[-0.015em] text-mr-text">
                  {capability.title}
                </h3>
                <div>
                  <p className="max-w-md text-[14px] leading-relaxed text-mr-text-muted">
                    {capability.body}
                  </p>
                  <ul className="mt-4 flex flex-wrap gap-x-5 gap-y-1.5">
                    {capability.points.map((point) => (
                      <li
                        key={point}
                        className="inline-flex items-center gap-1.5 text-[12.5px] text-mr-text-subtle"
                      >
                        <span className="h-1 w-1 rounded-full bg-mr-brand" aria-hidden="true" />
                        {point}
                      </li>
                    ))}
                  </ul>
                </div>
              </div>
            ))}
          </div>
        </div>
      </section>

      {/* Roles */}
      <section className="section border-b border-mr-border bg-mr-surface">
        <div className="container-public-content">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.4fr]">
            <div>
              <h2 className="text-h1 text-mr-text">Four roles, one ledger.</h2>
              <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-mr-text-muted">
                Each role sees the actions its wallet can actually sign. Nothing in the interface
                grants a permission the realm does not enforce.
              </p>
            </div>

            <div className="divide-y divide-mr-border border-y border-mr-border">
              {roles.map((role) => {
                const Icon = role.icon;
                return (
                  <div key={role.name} className="flex gap-4 py-5">
                    <span className="mt-0.5 flex h-9 w-9 flex-none items-center justify-center rounded-lg bg-mr-surface-subtle text-mr-text-muted">
                      <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                    </span>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-baseline gap-x-3 gap-y-1">
                        <h3 className="text-[15px] font-medium text-mr-text">{role.name}</h3>
                        <span className="text-[12px] text-mr-text-subtle">{role.actions}</span>
                      </div>
                      <p className="mt-1 text-[13.5px] leading-relaxed text-mr-text-muted">
                        {role.responsibility}
                      </p>
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      </section>

      {/* Transparency */}
      <section id="transparency" className="section">
        <div className="container-public-content">
          <div className="grid gap-10 lg:grid-cols-[0.9fr_1.4fr]">
            <div>
              <h2 className="mt-3 flex items-start gap-2 text-h1 text-mr-text">
                <ShieldAlert className="mt-1.5 h-5 w-5 flex-none text-mr-warning" aria-hidden="true" />
                <span>Transparency means saying what it cannot do.</span>
              </h2>
              <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-mr-text-muted">
                A ledger is evidence of writes, not proof of the physical world. These limits are
                part of the product, not a disclaimer bolted onto it.
              </p>
              <Link
                href="/about#transparency"
                className="mt-5 inline-flex items-center gap-1.5 text-[13.5px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
              >
                Read the full explanation
                <ArrowRight className="h-3.5 w-3.5" aria-hidden="true" />
              </Link>
            </div>

            <ul className="divide-y divide-mr-border border-y border-mr-border">
              {limits.map((limit) => (
                <li key={limit} className="flex gap-3 py-4 text-[13.5px] leading-relaxed text-mr-text-muted">
                  <span className="mt-2 h-1 w-1 flex-none rounded-full bg-mr-border-strong" aria-hidden="true" />
                  {limit}
                </li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      {/* Closing CTA */}
      <section className="border-t border-mr-border bg-mr-surface">
        <div className="container-public-content flex flex-col gap-6 py-14 sm:flex-row sm:items-center sm:justify-between">
          <div>
            <h2 className="text-[24px] font-medium tracking-[-0.02em] text-mr-text">
              Check a batch before you trust it.
            </h2>
            <p className="mt-1.5 text-[14px] text-mr-text-muted">
              Public reads, no account, no wallet.
            </p>
          </div>
          <div className="flex flex-wrap gap-2.5">
            <Link href="/verify">
              <Button size="lg">
                <BadgeCheck className="h-4 w-4" aria-hidden="true" />
                Verify a batch
              </Button>
            </Link>
            <Link href="/how-it-works">
              <Button variant="secondary" size="lg">
                <Boxes className="h-4 w-4" aria-hidden="true" />
                How it works
              </Button>
            </Link>
          </div>
        </div>
      </section>
    </div>
  );
}

function BatchRecordPreview() {
  return (
    <div className="relative">
      <div
        className="absolute -inset-3 -z-10 rounded-[26px] border border-mr-border/60 bg-mr-surface/40"
        aria-hidden="true"
      />
      <div className="overflow-hidden rounded-2xl border border-mr-border bg-mr-surface shadow-[0_24px_60px_-40px_rgba(14,26,36,0.4)]">
        <div className="flex items-center justify-between border-b border-mr-border px-5 py-3">
          <span className="text-[11px] font-semibold uppercase tracking-[0.09em] text-mr-text-subtle">
            Public record
          </span>
          <span className="inline-flex items-center gap-1.5 rounded-full bg-mr-success-soft px-2 py-0.5 text-[11px] font-medium text-mr-success">
            <BadgeCheck className="h-3 w-3" aria-hidden="true" />
            Illustrative example
          </span>
        </div>

        <div className="px-5 py-5">
          <p className="font-mono text-[12px] text-mr-text-subtle">demo-batch-001</p>
          <p className="mt-1.5 text-[17px] font-medium tracking-[-0.01em] text-mr-text">
            Demo Placebo Tablets 10 mg
          </p>
          <p className="mt-1 text-[12.5px] text-mr-text-muted">
            Northwind Fictional Manufacturing
          </p>

          <dl className="mt-5 grid grid-cols-2 gap-x-6 gap-y-3 border-t border-mr-border pt-4">
            {[
              ["Lot", "DEMO-LOT-2026-A"],
              ["Quantity", "1000"],
              ["Manufactured", "2026-01-15"],
              ["Expires", "2028-01-14"],
            ].map(([label, value]) => (
              <div key={label}>
                <dt className="text-[11px] font-semibold uppercase tracking-[0.08em] text-mr-text-subtle">
                  {label}
                </dt>
                <dd className="mt-0.5 font-mono text-[12px] text-mr-text">{value}</dd>
              </div>
            ))}
          </dl>

          <div className="mt-5 border-t border-mr-border pt-4">
            <p className="text-[11px] font-semibold uppercase tracking-[0.08em] text-mr-text-subtle">
              Custody
            </p>
            <div className="mt-3 flex items-center gap-2">
              <Chip label="Manufacturer" tone="brand" />
              <span className="h-px flex-1 bg-mr-border-strong" aria-hidden="true" />
              <Chip label="Distributor" tone="neutral" />
              <span className="h-px flex-1 bg-mr-border" aria-hidden="true" />
              <Chip label="Pharmacy" tone="muted" />
            </div>
          </div>

          <div className="mt-5 flex items-center gap-2 rounded-lg bg-mr-success-soft px-3 py-2">
            <ClipboardCheck className="h-4 w-4 text-mr-success" aria-hidden="true" />
            <p className="text-[12.5px] text-mr-success">No active recall on this batch</p>
          </div>
        </div>

        <div className="border-t border-mr-border bg-mr-canvas/60 px-5 py-2.5">
          <p className="text-[12px] text-mr-text-subtle">
            Example record for illustration. Verify a real batch to read the live ledger.
          </p>
        </div>
      </div>
    </div>
  );
}

function Chip({ label, tone }: { label: string; tone: "brand" | "neutral" | "muted" }) {
  return (
    <span
      className={
        tone === "brand"
          ? "rounded-md border border-mr-brand-border bg-mr-brand-soft px-2 py-1 text-[11px] font-medium text-mr-brand-ink"
          : tone === "neutral"
            ? "rounded-md border border-mr-border bg-mr-surface px-2 py-1 text-[11px] font-medium text-mr-text-muted"
            : "rounded-md border border-mr-border px-2 py-1 text-[11px] font-medium text-mr-text-muted"
      }
    >
      {label}
    </span>
  );
}
