import { Metadata } from "next";
import Link from "next/link";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { ShieldCheck, AlertTriangle, Eye, Lock, Database, Users, Box, Truck, Building2, Pill, Info } from "lucide-react";

export const metadata: Metadata = {
  title: "About MedRelay · MedRelay",
  description: "Learn about MedRelay's transparency model, roles, and limitations.",
};

export default function AboutPage() {
  return (
    <div className="mx-auto max-w-public-prose px-4 sm:px-6 py-8">
      <PageHeader
        title="About MedRelay"
        description="A transparent ledger for pharmaceutical custody and recall coordination on Gno.land."
      />

      <section className="mt-10 space-y-8">
        <article className="prose prose-mr max-w-none">
          <h2>What MedRelay is</h2>
          <p>
            MedRelay is a transparent supply-chain coordination ledger for pharmaceutical products.
            It records the custody of medicine batches as they move between organizations —
            manufacturers, distributors, pharmacies, and hospitals — and coordinates recall
            actions when a batch is found to be defective.
          </p>
          <p>
            The ledger runs on <strong>Gno.land</strong>, a blockchain platform where the application
            logic (the &quot;realm&quot;) is written in Gno (a Go-like language) and executed on-chain.
            All records are public, permanent, and tamper-evident.
          </p>

          <h2>Roles</h2>
          <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-5 mt-4">
            {[
              { label: "Manufacturer", desc: "Registers products and batches; initiates transfers", icon: <Box className="h-5 w-5" /> },
              { label: "Distributor", desc: "Receives and forwards batches; manages inventory", icon: <Truck className="h-5 w-5" /> },
              { label: "Pharmacy", desc: "Receives batches; dispenses to patients", icon: <Pill className="h-5 w-5" /> },
              { label: "Hospital", desc: "Receives batches; administers to patients", icon: <Building2 className="h-5 w-5" /> },
              { label: "Regulator", desc: "Approves organizations; issues and clears recalls", icon: <ShieldCheck className="h-5 w-5" /> },
            ].map((role, i) => (
              <div key={i} className="p-4 rounded-lg border bg-mr-surface border-mr-border">
                <div className="flex items-center gap-2 mb-2">
                  <div className="w-8 h-8 rounded-lg bg-mr-brand-soft flex items-center justify-center">
                    {role.icon}
                  </div>
                  <h4 className="font-semibold">{role.label}</h4>
                </div>
                <p className="text-sm text-mr-text-muted">{role.desc}</p>
              </div>
            ))}
          </div>

          <h2 className="mt-10">Transparency model</h2>
          <p>
            MedRelay is built on the principle that <strong>supply-chain data should be public</strong>.
            The ledger exposes:
          </p>
          <ul className="list-disc list-inside space-y-2 mt-2">
            <li>All organization records (name, type, status, wallet address)</li>
            <li>All product and batch records (including lot numbers, dates, quantities)</li>
            <li>All custody transfers (sender, recipient, quantity, status, timestamps)</li>
            <li>All recall records (reason, severity, status, issuer, clearance)</li>
            <li>Per-transfer and per-recall audit trails</li>
          </ul>
          <p className="mt-4">
            <strong>All data is public and permanent.</strong> Do not enter patient information,
            confidential commercial data, or personally identifiable information on this ledger.
          </p>

          <h2 className="mt-10">What the blockchain cannot establish</h2>
          <div className="grid gap-4 md:grid-cols-2 mt-4">
            <Card className="border-mr-danger/20 bg-mr-danger-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-mr-danger" />
                  <span>No physical authenticity proof</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-mr-danger/90">
                  A ledger record shows what was registered for a batch ID. It is <strong>not proof
                  that a physical package is genuine, unaltered, or safe.</strong> The ledger only
                  records digital claims; it cannot verify physical custody, storage conditions,
                  or tampering.
                </p>
              </CardContent>
            </Card>
            <Card className="border-mr-warning/20 bg-mr-warning-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <AlertTriangle className="h-5 w-5 text-mr-warning" />
                  <span>Self-reported recall data</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-mr-warning/90">
                  Recall response quantities (<strong>Quarantined, Dispensed before recall,
                  Damaged, Returned</strong>) are self-reported by organizations. The realm stores
                  them as claims only — it cannot verify physical quarantine, dispensing, damage,
                  or returns.
                </p>
              </CardContent>
            </Card>
            <Card className="border-mr-info/20 bg-mr-info-soft">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Info className="h-5 w-5 text-mr-info" />
                  <span>No global indexes</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-mr-info/90">
                  There is no global recall directory, no global transfer index, and no pagination
                  in the realm. Public discovery requires lookup by ID or bounded traversal
                  with explicit coverage notices.
                </p>
              </CardContent>
            </Card>
            <Card className="border-mr-neutral/20 bg-mr-surface-subtle">
              <CardHeader>
                <CardTitle className="flex items-center gap-2">
                  <Lock className="h-5 w-5 text-mr-text-muted" />
                  <span>Wallet ≠ identity</span>
                </CardTitle>
              </CardHeader>
              <CardContent>
                <p className="text-sm text-mr-text-muted">
                  A wallet address proves control of an address, not a person&apos;s real-world
                  identity. The realm binds one wallet to one organization permanently; there is
                  no wallet rotation or operator wallets.
                </p>
              </CardContent>
            </Card>
          </div>

          <h2 className="mt-10">Hackathon demo context</h2>
          <p>
            This is a demonstration deployment for the Gnome Tavern Hackathon. All organizations,
            products, batches, transfers, and recalls are <strong>fictional</strong>. No real
            pharmaceutical data, patient information, or commercial secrets are present.
          </p>

          <h2 className="mt-10">Links</h2>
          <ul className="list-disc list-inside space-y-2 mt-2">
            <li><Link href="/verify" className="text-mr-brand hover:underline">Verify a batch</Link></li>
            <li><Link href="/recalls" className="text-mr-brand hover:underline">Recall lookup</Link></li>
            <li><Link href="/how-it-works" className="text-mr-brand hover:underline">How it works</Link></li>
          </ul>
        </article>
      </section>
    </div>
  );
}