import type { Metadata } from "next";
import Link from "next/link";
import {
  ArrowUpRight,
  Building2,
  Database,
  Factory,
  Hospital,
  Lock,
  Pill,
  ShieldAlert,
  ShieldCheck,
  Truck,
  Users,
} from "lucide-react";
import { getGnoConfig } from "@/lib/config/env";

export const metadata: Metadata = {
  title: "About",
  description:
    "How MedRelay records pharmaceutical custody on Gno.land, which roles it serves, and what its public records can and cannot prove.",
};

const roles = [
  {
    icon: Factory,
    name: "Manufacturer",
    body: "Registers products and creates the batches that enter the supply chain.",
    actions: "Products · Batches · Transfers",
  },
  {
    icon: Truck,
    name: "Distributor",
    body: "Takes custody, forwards units, and answers recall obligations for what it holds.",
    actions: "Accept · Forward · Report",
  },
  {
    icon: Pill,
    name: "Pharmacy",
    body: "Receives units and reads the public record before dispensing.",
    actions: "Verify · Accept · Acknowledge",
  },
  {
    icon: Hospital,
    name: "Hospital",
    body: "Receives units at scale and checks batch history before administration.",
    actions: "Verify · Accept · Acknowledge",
  },
  {
    icon: ShieldCheck,
    name: "Regulator",
    body: "Binds organizations to wallets, approves them, issues recalls and reviews oversight.",
    actions: "Register · Approve · Recall",
  },
];

const publicReads = [
  "Organization records: name, type, status and bound wallet",
  "Product and batch records, including lot numbers, dates and quantities",
  "Custody transfers: sender, recipient, quantity, status and timestamps",
  "Recall records: reason, severity, state, issuer and clearance",
  "Per-transfer and per-recall audit trails",
];

const limits = [
  {
    icon: ShieldAlert,
    title: "No proof of physical authenticity",
    body: "A ledger record shows what was registered for a batch ID. It is not proof that a physical package is genuine, unaltered or safe. Physical custody, storage conditions and tampering stay outside the ledger.",
    tone: "danger" as const,
  },
  {
    icon: Users,
    title: "Recall data is self-reported",
    body: "Quarantined, dispensed-before-recall, damaged and returned quantities are claims made by organizations. The realm stores them; it cannot verify the physical outcome they describe.",
    tone: "warning" as const,
  },
  {
    icon: Database,
    title: "No global indexes",
    body: "There is no global recall directory, transfer index or organization-to-batch index in the realm. Discovery needs an identifier or a bounded traversal, and the interface marks every partial list.",
    tone: "info" as const,
  },
  {
    icon: Lock,
    title: "A wallet is not an identity",
    body: "A wallet proves control of an address, not a person or a company. The realm binds one wallet to one organization permanently, with no rotation and no operator wallets.",
    tone: "neutral" as const,
  },
];

const toneStyles = {
  danger: "bg-mr-danger-soft text-mr-danger",
  warning: "bg-mr-warning-soft text-mr-warning",
  info: "bg-mr-info-soft text-mr-info",
  neutral: "bg-mr-surface-subtle text-mr-text-muted",
};

export default function AboutPage() {
  const config = getGnoConfig();

  return (
    <div className="container-public-content py-12 sm:py-16">
      <header className="max-w-3xl">
        <h1 className="text-hero text-balance text-mr-text">
          A public record for pharmaceutical custody.
        </h1>
        <p className="mt-5 max-w-xl text-[16px] leading-relaxed text-mr-text-muted">
          MedRelay records how medicine batches move between organizations, and coordinates
          recalls when a batch is flagged. It runs on Gno.land, where the application logic is a
          public realm and every write is permanent.
        </p>
        <div className="mt-6 flex flex-wrap items-center gap-x-5 gap-y-2 text-[12px] text-mr-text-subtle">
          <span className="inline-flex items-center gap-1.5">
            <span className="h-1.5 w-1.5 rounded-full bg-mr-success" aria-hidden="true" />
            Chain <span className="font-mono text-mr-text-muted">{config.chainId}</span>
          </span>
          <span className="break-all font-mono text-mr-text-muted">{config.realmPath}</span>
        </div>
      </header>

      <section className="mt-14 grid gap-10 border-t border-mr-border pt-10 lg:grid-cols-[0.85fr_1.4fr]" aria-labelledby="what">
        <div>
          <h2 id="what" className="text-h1 text-mr-text">
            What it is
          </h2>
        </div>
        <div className="max-w-[34rem] space-y-4 text-[14.5px] leading-relaxed text-mr-text-muted">
          <p>
            A batch is a physical thing with a paper trail. MedRelay turns that trail into a
            shared record: the manufacturer registers the batch, each custodian accepts it, and a
            recall is visible to everyone at once instead of travelling through email.
          </p>
          <p>
            The realm enforces who may write. The interface only shows actions the connected
            wallet can actually sign, and reads are open to anyone with a browser — no account, no
            wallet, no permission.
          </p>
          <p className="text-mr-text">
            All records are public and permanent. Never enter patient information, confidential
            commercial data or personal data on this ledger.
          </p>
        </div>
      </section>

      <section className="mt-14" aria-labelledby="roles">
        <div className="flex flex-wrap items-end justify-between gap-3">
          <h2 id="roles" className="text-h1 text-mr-text">
            Five roles, one record
          </h2>
          <span className="text-[12px] text-mr-text-subtle">
            Permissions are enforced by the realm, not the interface
          </span>
        </div>

        <div className="mt-7 divide-y divide-mr-border border-y border-mr-border">
          {roles.map((role) => {
            const Icon = role.icon;
            return (
              <div key={role.name} className="grid gap-4 py-5 sm:grid-cols-[40px_160px_1fr_auto] sm:items-center sm:gap-6">
                <span className="flex h-9 w-9 items-center justify-center rounded-lg bg-mr-surface-subtle text-mr-text-muted">
                  <Icon className="h-[18px] w-[18px]" aria-hidden="true" />
                </span>
                <h3 className="text-[14px] font-medium text-mr-text">{role.name}</h3>
                <p className="max-w-[58ch] text-[13px] leading-relaxed text-mr-text-muted">{role.body}</p>
                <span className="text-[12px] text-mr-text-subtle sm:text-right">{role.actions}</span>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-14 grid gap-10 lg:grid-cols-[0.85fr_1.4fr]" aria-labelledby="public">
        <div>
          <h2 id="public" className="text-h1 text-mr-text">
            What anyone can read
          </h2>
          <p className="mt-3 max-w-sm text-[14px] leading-relaxed text-mr-text-muted">
            Public reads are the point of the system. A pharmacy, auditor or regulator should not
            have to ask for access to check a batch.
          </p>
        </div>
        <ul className="max-w-[72ch] divide-y divide-mr-border border-y border-mr-border">
          {publicReads.map((item) => (
            <li key={item} className="flex gap-3 py-3.5 text-[13.5px] leading-relaxed text-mr-text-muted">
              <span className="mt-2 h-1 w-1 flex-none rounded-full bg-mr-brand" aria-hidden="true" />
              {item}
            </li>
          ))}
        </ul>
      </section>

      <section id="transparency" className="mt-16 scroll-mt-24" aria-labelledby="limits">
        <div className="max-w-2xl">
          <h2 id="limits" className="text-h1 text-balance text-mr-text">
            What this ledger cannot establish.
          </h2>
          <p className="mt-3 max-w-[34rem] text-[14.5px] leading-relaxed text-mr-text-muted">
            A ledger is strong evidence of writes and weak evidence of the physical world. Both
            facts belong in the product.
          </p>
        </div>

        <div className="mt-9 grid gap-x-10 gap-y-8 sm:grid-cols-2">
          {limits.map((limit) => {
            const Icon = limit.icon;
            return (
              <div key={limit.title} className="border-t border-mr-border pt-5">
                <span
                  className={`inline-flex h-8 w-8 items-center justify-center rounded-full ${toneStyles[limit.tone]}`}
                  aria-hidden="true"
                >
                  <Icon className="h-4 w-4" />
                </span>
                <h3 className="mt-3 text-[14px] font-medium text-mr-text">{limit.title}</h3>
                <p className="mt-1.5 max-w-[52ch] text-[13px] leading-relaxed text-mr-text-muted">
                  {limit.body}
                </p>
              </div>
            );
          })}
        </div>
      </section>

      <section className="mt-14 grid gap-8 border-t border-mr-border pt-10 lg:grid-cols-2" aria-labelledby="context">
        <div>
          <h2 id="context" className="text-[18px] font-medium tracking-[-0.015em] text-mr-text">
            Demonstration context
          </h2>
          <p className="mt-2 max-w-lg text-[13.5px] leading-relaxed text-mr-text-muted">
            This is a demonstration deployment for the Gnome Tavern Hackathon. Organizations,
            products, batches, transfers and recalls shown as examples are fictional. No real
            pharmaceutical data, patient information or commercial secrets are present.
          </p>
        </div>

        <div>
          <h2 className="text-[18px] font-medium tracking-[-0.015em] text-mr-text">Keep reading</h2>
          <ul className="mt-3 divide-y divide-mr-border border-y border-mr-border">
            {[
              { href: "/verify", label: "Verify a batch", icon: ShieldCheck },
              { href: "/recalls", label: "Recall lookup", icon: ShieldAlert },
              { href: "/how-it-works", label: "The nine-stage lifecycle", icon: Building2 },
            ].map((link) => {
              const Icon = link.icon;
              return (
                <li key={link.href}>
                  <Link
                    href={link.href}
                    className="flex items-center justify-between gap-3 py-3 text-[13.5px] font-medium text-mr-text transition-colors hover:text-mr-brand-text"
                  >
                    <span className="inline-flex items-center gap-2.5">
                      <Icon className="h-4 w-4 text-mr-text-subtle" aria-hidden="true" />
                      {link.label}
                    </span>
                    <ArrowUpRight className="h-4 w-4 text-mr-text-subtle" aria-hidden="true" />
                  </Link>
                </li>
              );
            })}
          </ul>
        </div>
      </section>
    </div>
  );
}
