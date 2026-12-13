import { Metadata } from "next";
import { PageHeader } from "@/components/layout/PageHeader";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, type BadgeTone } from "@/components/ui/badge";
import { ShieldCheck, Box, Boxes, Truck, RotateCcw, AlertTriangle, Eye, Lock, Database, Users, ArrowRight, Package, Info } from "lucide-react";

export const metadata: Metadata = {
  title: "How it works · MedRelay",
  description: "Learn the supply-chain and recall lifecycle on the MedRelay ledger.",
};

const steps = [
  {
    number: 1,
    title: "Organization onboarding",
    description: "The regulator registers an organization and binds its wallet address permanently. The organization starts in <code>Pending</code> status.",
    icon: <ShieldCheck className="h-6 w-6" />,
    badge: "Regulator",
    color: "brand",
  },
  {
    number: 2,
    title: "Organization approval",
    description: "The regulator approves the organization, changing its status to <code>Active</code>. Only active organizations can perform write actions.",
    icon: <ShieldCheck className="h-6 w-6" />,
    badge: "Regulator",
    color: "brand",
  },
  {
    number: 3,
    title: "Product registration",
    description: "An active manufacturer registers a product with a unique code, name, and description. The product is bound to the manufacturer's organization.",
    icon: <Boxes className="h-6 w-6" />,
    badge: "Manufacturer",
    color: "success",
  },
  {
    number: 4,
    title: "Batch registration",
    description: "The manufacturer registers a batch for one of its products, providing a lot number, manufacture/expiry dates, and initial quantity. This seeds the manufacturer's inventory.",
    icon: <Package className="h-6 w-6" />,
    badge: "Manufacturer",
    color: "success",
  },
  {
    number: 5,
    title: "Custody transfers",
    description: "An organization initiates a transfer to another active organization. The sender's <code>Available</code> decreases and <code>Reserved</code> increases. The recipient must <code>Accept</code> (increasing their <code>Available</code>) or <code>Reject</code> (releasing the sender's <code>Reserved</code>). The sender can <code>Cancel</code> before acceptance.",
    icon: <RotateCcw className="h-6 w-6" />,
    badge: "Active org",
    color: "info",
  },
  {
    number: 6,
    title: "Recall issuance",
    description: "The regulator issues a recall for a batch with a reason and severity. This immediately <strong>blocks new transfers and acceptance</code> for that batch. Pending transfers can still be rejected, cancelled, or resolved by the regulator.",
    icon: <AlertTriangle className="h-6 w-6" />,
    badge: "Regulator",
    color: "danger",
  },
  {
    number: 7,
    title: "Recall acknowledgement & response",
    description: "Affected organizations acknowledge the recall and submit self-reported disposition quantities: <code>Quarantined</code>, <code>Dispensed before recall</code>, <code>Damaged</code>, <code>Returned</code>. The realm computes <code>LedgerHolding</code> and <code>Unreconciled</code>.",
    icon: <AlertTriangle className="h-6 w-6" />,
    badge: "Affected org",
    color: "warning",
  },
  {
    number: 8,
    title: "Recall clearance",
    description: "The regulator clears the recall when satisfied. This restores transfer operations for the batch. The recall record remains on the ledger with status <code>Cleared</code>.",
    icon: <AlertTriangle className="h-6 w-6" />,
    badge: "Regulator",
    color: "success",
  },
];

const provenanceItems = [
  { label: "On-chain fact", desc: "A value stored in the realm and returned by a read (e.g., batch lot number, transfer status).", icon: <Database className="h-5 w-5" /> },
  { label: "Contract-computed", desc: "A value derived by the realm at write time (e.g., <code>LedgerHolding</code>, <code>Unreconciled</code>, <code>Expired</code>).", icon: <Eye className="h-5 w-5" /> },
  { label: "Self-reported", desc: "A claim submitted by an organization; the realm cannot verify it (e.g., <code>Quarantined</code>, <code>DispensedBeforeRecall</code>).", icon: <Users className="h-5 w-5" /> },
  { label: "Physical-world fact", desc: "A matter the ledger cannot establish (e.g., whether a package is genuine).", icon: <Lock className="h-5 w-5" /> },
];

export default function HowItWorksPage() {
  return (
    <div className="mx-auto max-w-public-prose px-4 sm:px-6 py-8">
      <PageHeader
        title="How it works"
        description="The supply-chain and recall lifecycle on the MedRelay ledger, step by step."
      />

      <section className="mt-10 space-y-6">
        <h2 className="text-h2">Lifecycle steps</h2>
        <div className="space-y-6">
          {steps.map((step, i) => (
            <div key={i} className="flex gap-4 p-4 rounded-lg border bg-mr-surface border-mr-border">
              <div className="flex-shrink-0 w-12 h-12 rounded-lg bg-mr-brand-soft flex items-center justify-center">
                {step.icon}
              </div>
              <div className="flex-1">
                <div className="flex items-center gap-2 mb-2">
                  <span className="text-2xl font-bold text-mr-text-muted">{step.number}</span>
                  <h3 className="text-h3">{step.title}</h3>
                  <Badge tone={step.color as BadgeTone}>{step.badge}</Badge>
                </div>
                <div dangerouslySetInnerHTML={{ __html: step.description }} className="text-body text-mr-text-muted" />
              </div>
              {i < steps.length - 1 && (
                <div className="flex-shrink-0 flex items-center justify-center text-mr-text-subtle">
                  <ArrowRight className="h-6 w-6" />
                </div>
              )}
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16 space-y-6">
        <h2 className="text-h2">Provenance: what kind of data is this?</h2>
        <p className="text-mr-text-muted">
          Every piece of data on the ledger belongs to one of four provenance layers.
          The UI labels each value so you know what you&apos;re looking at.
        </p>
        <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-4 mt-6">
          {provenanceItems.map((item, i) => (
            <div key={i} className="p-4 rounded-lg border bg-mr-surface border-mr-border">
              <div className="w-10 h-10 rounded-lg bg-mr-brand-soft flex items-center justify-center mb-3">
                {item.icon}
              </div>
              <h4 className="font-semibold mb-1">{item.label}</h4>
              <p className="text-sm text-mr-text-muted">{item.desc}</p>
            </div>
          ))}
        </div>
      </section>

      <section className="mt-16">
        <h2 className="text-h2">Key limitations</h2>
        <div className="grid gap-4 md:grid-cols-2 mt-6">
          <div className="p-4 rounded-lg border bg-mr-danger-soft border-mr-danger/20">
            <h4 className="font-semibold text-mr-danger flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              No physical authenticity proof
            </h4>
            <p className="mt-2 text-sm text-mr-danger/90">
              A ledger record shows what was registered for a batch ID. It is <strong>not proof
              that a physical package is genuine, unaltered, or safe.</strong>
            </p>
          </div>
          <div className="p-4 rounded-lg border bg-mr-warning-soft border-mr-warning/20">
            <h4 className="font-semibold text-mr-warning flex items-center gap-2">
              <AlertTriangle className="h-5 w-5" />
              Self-reported recall data
            </h4>
            <p className="mt-2 text-sm text-mr-warning/90">
              Recall quantities (<code>Quarantined</code>, <code>DispensedBeforeRecall</code>,
              <code>Damaged</code>, <code>Returned</code>) are self-reported claims.
              The realm cannot verify physical quarantine, dispensing, damage, or returns.
            </p>
          </div>
          <div className="p-4 rounded-lg border bg-mr-info-soft border-mr-info/20">
            <h4 className="font-semibold text-mr-info flex items-center gap-2">
              <Info className="h-5 w-5" />
              No global indexes or pagination
            </h4>
            <p className="mt-2 text-sm text-mr-info/90">
              There is no global recall directory, no global transfer index, no organization-to-batch
              index, and no pagination. Discovery requires lookup by ID or bounded traversal.
            </p>
          </div>
          <div className="p-4 rounded-lg border bg-mr-surface-subtle border-mr-border">
            <h4 className="font-semibold flex items-center gap-2">
              <Lock className="h-5 w-5" />
              Wallet ≠ identity
            </h4>
            <p className="mt-2 text-sm text-mr-text-muted">
              A wallet address proves control of an address, not a person&apos;s real-world identity.
              One wallet = one organization permanently; no rotation or operator wallets.
            </p>
          </div>
        </div>
      </section>
    </div>
  );
}