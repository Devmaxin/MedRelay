"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Textarea } from "@/components/ui/input";
import { PageHeader } from "@/components/layout/PageHeader";
import { TxStatusPanel } from "@/features/blockchain/TxStatusPanel";
import { useRealmTx } from "@/features/blockchain/useRealmTx";
import { buildRegisterProductMessage } from "@/features/blockchain/writes";
import { Notice } from "@/features/shared/PageState";
import { useRealm } from "@/features/shared/useRealm";
import { useActiveOrg } from "./useActiveOrg";
import type { Product } from "@/lib/types/medrelay";

export function NewProductScreen() {
  const org = useActiveOrg();
  const { config } = useRealm();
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
    <div className="container-form-panel space-y-8">
      <PageHeader
        title="Register product"
        description={`Creates a product owned by ${org?.name ?? "your organization"}. The product is Registered immediately; there is no approval step.`}
      />

      <form onSubmit={onSubmit} className="space-y-6">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Product ID"
            value={values.id}
            onChange={(event) => update("id", event.target.value)}
            placeholder="prod-amx"
            hint="1–64 characters: letters, digits, - or _"
            autoComplete="off"
            spellCheck={false}
            required
          />
          <Input
            label="Product code"
            value={values.code}
            onChange={(event) => update("code", event.target.value)}
            placeholder="AMX-500"
            hint="Globally unique: letters, digits, . - or _"
            autoComplete="off"
            spellCheck={false}
            required
          />
        </div>
        <Input
          label="Product name"
          value={values.name}
          onChange={(event) => update("name", event.target.value)}
          placeholder="Amoxicillin 500 mg capsules"
          required
        />
        <Textarea
          label="Description"
          value={values.description}
          onChange={(event) => update("description", event.target.value)}
          placeholder="Optional product description"
          characterLimit={512}
          rows={4}
        />

        <div className="rounded-lg bg-mr-surface-subtle px-4 py-3.5 ring-1 ring-mr-border">
          <p className="text-caption text-mr-text-subtle">Manufacturer</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-mr-text-muted">
            {org ? `${org.name} (${org.id})` : "Unavailable"} — sent as the manufacturer ID. The realm
            checks that the signing wallet owns it.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-mr-border pt-5">
          <Button
            type="submit"
            disabled={tx.busy}
            loading={tx.busy}
            icon={<Send className="h-4 w-4" aria-hidden="true" />}
          >
            Register product
          </Button>
          <Link
            href="/app/products"
            className="text-[13px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
          >
            Cancel
          </Link>
        </div>
        {tx.blocker ? <p className="text-[12.5px] text-mr-warning">{tx.blocker}</p> : null}
      </form>

      <TxStatusPanel state={tx.state} />

      {tx.state.kind === "confirmed" ? (
        <Notice tone="info" title="Product registered">
          <p className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-mr-success" aria-hidden="true" />
            <span>
              The node includes this transaction in block {tx.state.height}.{" "}
              <Link
                href={`/app/products/${encodeURIComponent(values.id.trim())}`}
                className="font-medium underline"
              >
                Open the product
              </Link>{" "}
              or{" "}
              <Link href="/app/batches/new" className="font-medium underline">
                register a batch
              </Link>
              .
            </span>
          </p>
        </Notice>
      ) : null}
    </div>
  );
}
