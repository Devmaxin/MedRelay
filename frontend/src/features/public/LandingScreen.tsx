"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { useRouter } from "next/navigation";
import {
  ArrowRight,
  AlertTriangle,
  Boxes,
  Building2,
  ClipboardList,
  Factory,
  Hospital,
  ScanLine,
  ShieldCheck,
  Truck,
  Wallet,
} from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { useAdenaWallet } from "@/features/wallet/useAdenaWallet";
import { useRole } from "@/features/wallet/RoleProvider";
import { getGnoConfig } from "@/lib/config/env";

const ledgerHolds = [
  {
    icon: Boxes,
    title: "Registered batches",
    body: "A manufacturer registers a product and batch, seeding that batch into its on-chain inventory.",
  },
  {
    icon: Truck,
    title: "Custody transfers",
    body: "Units move only when the recipient organization accepts. Each transfer leaves an audit record.",
  },
  {
    icon: AlertTriangle,
    title: "Recall coordination",
    body: "The regulator issues a recall per batch; affected organizations acknowledge it and report disposition.",
  },
];

const roles = [
  { icon: Factory, label: "Manufacturer", body: "Registers products and batches." },
  { icon: Truck, label: "Distributor", body: "Accepts and forwards custody." },
  { icon: Hospital, label: "Pharmacy / Hospital", body: "Receives units and reports recall disposition." },
  { icon: ShieldCheck, label: "Regulator", body: "Approves organizations and issues recalls." },
];

export function LandingScreen() {
  const router = useRouter();
  const config = getGnoConfig();
  const wallet = useAdenaWallet();
  const { role, phase } = useRole();
  const [batchId, setBatchId] = useState("");

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const id = batchId.trim();
    if (!id) return;
    router.push(`/verify/${encodeURIComponent(id)}`);
  }

  const workspaceHref =
    role.kind === "regulator"
      ? "/regulator"
      : role.kind === "organization" && role.status === "Active"
        ? "/app"
        : null;
  const workspaceLabel = role.kind === "regulator" ? "Open regulator console" : "Open workspace";

  return (
    <div className="space-y-14">
      <section className="max-w-3xl">
        <Badge tone="brand">Gnome Tavern Hackathon · Gno.land</Badge>
        <h1 className="mt-4 text-h1 text-mr-text">
          A transparent ledger for pharmaceutical custody and recalls.
        </h1>
        <p className="mt-3 max-w-2xl text-body text-mr-text-muted">
          Verify a batch, follow custody, and coordinate recalls on Gno.land. Records are public,
          permanent, and readable without a wallet.
        </p>

        <form onSubmit={onSubmit} className="mt-7 flex flex-col gap-3 sm:flex-row sm:items-end">
          <div className="flex-1">
            <Input
              label="Batch ID"
              name="batchId"
              value={batchId}
              onChange={(event) => setBatchId(event.target.value)}
              placeholder="e.g. batch-amx-001"
              aria-label="Batch ID"
              autoComplete="off"
              spellCheck={false}
            />
          </div>
          <Button type="submit" size="lg" disabled={batchId.trim().length === 0}>
            <ScanLine aria-hidden className="size-4" /> Verify batch
          </Button>
        </form>
        <div className="mt-3 flex flex-wrap items-center gap-3 text-sm">
          {workspaceHref ? (
            <Link href={workspaceHref} className="inline-flex items-center gap-1 font-medium text-mr-brand hover:underline">
              {workspaceLabel} <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          ) : wallet.available && wallet.phase !== "connected" ? (
            <button
              type="button"
              onClick={() => void wallet.connect()}
              className="inline-flex items-center gap-1 font-medium text-mr-brand hover:underline"
            >
              <Wallet aria-hidden className="size-3.5" /> Connect Adena for the workspace
            </button>
          ) : phase === "resolving" ? (
            <span className="text-mr-text-muted">Resolving wallet identity…</span>
          ) : (
            <Link href="/recalls" className="inline-flex items-center gap-1 font-medium text-mr-brand hover:underline">
              Look up a recall <ArrowRight aria-hidden className="size-3.5" />
            </Link>
          )}
          <Link href="/how-it-works" className="text-mr-text-muted hover:underline">
            How it works
          </Link>
        </div>
      </section>

      <section>
        <h2 className="text-h2 text-mr-text">What the ledger holds</h2>
        <div className="mt-4 grid gap-4 sm:grid-cols-3">
          {ledgerHolds.map(({ icon: Icon, title, body }) => (
            <Card key={title}>
              <CardContent>
                <Icon aria-hidden className="size-5 text-mr-brand-strong" />
                <h3 className="mt-3 text-h3 text-mr-text">{title}</h3>
                <p className="mt-1 text-body text-mr-text-muted">{body}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-h2 text-mr-text">Who uses MedRelay</h2>
        <div className="mt-4 grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {roles.map(({ icon: Icon, label, body }) => (
            <div key={label} className="panel p-4">
              <div className="flex items-center gap-2">
                <Icon aria-hidden className="size-4 text-mr-text-muted" />
                <p className="text-sm font-medium text-mr-text">{label}</p>
              </div>
              <p className="mt-1 text-sm text-mr-text-muted">{body}</p>
            </div>
          ))}
        </div>
      </section>

      <section>
        <h2 className="text-h2 text-mr-text">How it works</h2>
        <ol className="mt-4 grid gap-4 sm:grid-cols-3">
          {[
            { icon: Building2, title: "1. Register", body: "The regulator registers each organization and approves its wallet." },
            { icon: ClipboardList, title: "2. Record custody", body: "Batches enter inventory; transfers move units after recipient acceptance." },
            { icon: ScanLine, title: "3. Verify or recall", body: "Anyone can verify a batch; the regulator can put a batch under recall." },
          ].map(({ icon: Icon, title, body }) => (
            <li key={title} className="panel p-4">
              <Icon aria-hidden className="size-5 text-mr-brand-strong" />
              <p className="mt-2 font-medium text-mr-text">{title}</p>
              <p className="mt-1 text-sm text-mr-text-muted">{body}</p>
            </li>
          ))}
        </ol>
        <Link href="/how-it-works" className="mt-4 inline-flex items-center gap-1 text-sm font-medium text-mr-brand hover:underline">
          Read the full lifecycle <ArrowRight aria-hidden className="size-3.5" />
        </Link>
      </section>

      <section className="panel border-mr-warning/30 bg-mr-warning-soft p-5">
        <h2 className="flex items-center gap-2 text-h3 text-mr-warning">
          <AlertTriangle aria-hidden className="size-5" /> Transparency and its limits
        </h2>
        <p className="mt-2 max-w-3xl text-body text-mr-text-muted">
          These records are public and permanent. The ledger proves what a wallet wrote and when.
          It does not prove that a physical package is genuine, and recall disposition quantities
          are self-reported by organizations. MedRelay stores no patient health information.
        </p>
      </section>

      <p className="text-xs text-mr-text-muted">
        Reading from chain <span className="font-mono">{config.chainId}</span> · realm{" "}
        <span className="font-mono break-all">{config.realmPath}</span>
      </p>
    </div>
  );
}
