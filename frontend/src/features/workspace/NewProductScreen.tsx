"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Textarea } from "@/components/ui/input";
import { TxStatusPanel } from "@/features/blockchain/TxStatusPanel";
import { useRealmTx } from "@/features/blockchain/useRealmTx";
import { buildRegisterProductMessage } from "@/features/blockchain/writes";
import { Notice } from "@/features/shared/PageState";
import { useRealm } from "@/features/shared/useRealm";
import { useActiveOrg } from "./useActiveOrg";
import type { Product } from "@/lib/types/medrelay";

export function NewProductScreen() {
  const org = useActiveOrg();
  const { config, reader } = useRealm();
  const [values, setValues] = useState({ id: "", name: "", code: "", description: "" });

  const blocker = !org
    ? "No organization identity."
    : org.type !== "Manufacturer"
      ? "Only a manufacturer organization can register products."
      : org.status !== "Active"
        ? `Your organization is ${org.status}; writes require an active organization.`
        : null;

  const tx = useRealmTx<Product>({
    blocker,
    build: (caller) => {
      if (!org) throw new Error("No organization identity.");
      return buildRegisterProductMessage(
        { caller, realmPath: config.realmPath },
        {
          id: values.id,
          name: values.name,
          code: values.code,
          description: values.description,
          manufacturerId: org.id,
        },
      );
    },
    readBack: (realmReader) => realmReader.getProduct(values.id.trim()),
  });

  function update(name: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void tx.submit();
  }

  return (
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-h1 text-mr-text">Register product</h1>
        <p className="mt-1 text-body text-mr-text-muted">
          Creates a product owned by {org?.name ?? "your organization"}. The product is{" "}
          <code className="font-mono">Registered</code> immediately; there is no approval step.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Product details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
            <div className="grid gap-4 sm:grid-cols-2">
              <Input label="Product ID" value={values.id} onChange={(event) => update("id", event.target.value)} placeholder="prod-amx" hint="1–64 characters: letters, digits, - or _" autoComplete="off" spellCheck={false} required />
              <Input label="Product code" value={values.code} onChange={(event) => update("code", event.target.value)} placeholder="AMX-500" hint="Globally unique: letters, digits, . - or _" autoComplete="off" spellCheck={false} required />
            </div>
            <Input label="Product name" value={values.name} onChange={(event) => update("name", event.target.value)} placeholder="Amoxicillin 500 mg capsules" required />
            <Textarea label="Description" value={values.description} onChange={(event) => update("description", event.target.value)} placeholder="Optional product description" characterLimit={512} rows={4} />
            <div className="rounded-md border border-mr-border bg-mr-surface-subtle p-3 text-sm">
              <p className="font-medium text-mr-text">Manufacturer</p>
              <p className="mt-1 text-mr-text-muted">
                {org ? `${org.name} (${org.id})` : "Unavailable"} — sent as the manufacturer ID. The realm checks that the signing wallet owns it.
              </p>
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={tx.busy} loading={tx.busy} icon={<Send aria-hidden className="size-4" />}>
                Register product
              </Button>
              <Link href="/app/products" className="text-sm font-medium text-mr-text-muted hover:underline">Cancel</Link>
            </div>
            {tx.blocker ? <p className="text-xs text-mr-warning">{tx.blocker}</p> : null}
          </form>
        </CardContent>
      </Card>

      <TxStatusPanel state={tx.state} />

      {tx.state.kind === "confirmed" ? (
        <Notice tone="info" title="Product registered">
          <p className="flex items-start gap-2">
            <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-mr-success" />
            <span>
              The node includes this transaction in block {tx.state.height}.{" "}
              <Link href={`/app/products/${encodeURIComponent(values.id.trim())}`} className="font-medium underline">
                Open the product
              </Link>{" "}
              or{" "}
              <Link href="/app/batches/new" className="font-medium underline">register a batch</Link>.
            </span>
          </p>
        </Notice>
      ) : null}
    </div>
  );
}
