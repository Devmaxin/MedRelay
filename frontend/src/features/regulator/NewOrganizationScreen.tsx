"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { PageHeader } from "@/components/layout/PageHeader";
import { TxStatusPanel } from "@/features/blockchain/TxStatusPanel";
import { useRealmTx } from "@/features/blockchain/useRealmTx";
import { buildRegisterOrganizationMessage } from "@/features/blockchain/writes";
import { Notice } from "@/features/shared/PageState";
import { useRealm } from "@/features/shared/useRealm";
import type { Organization } from "@/lib/types/medrelay";

export function NewOrganizationScreen() {
  const { config } = useRealm();
  const [values, setValues] = useState({ id: "", name: "", type: "Manufacturer", wallet: "" });

  const tx = useRealmTx<Organization>({
    build: (caller) =>
      buildRegisterOrganizationMessage(
        { caller, realmPath: config.realmPath },
        { id: values.id, name: values.name, type: values.type, wallet: values.wallet },
      ),
    readBack: (reader) => reader.getOrganization(values.id.trim()),
  });

  function update(name: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void tx.submit();
  }

  const confirmedState = tx.state.kind === "confirmed" ? tx.state : null;

  return (
    <div className="container-form-panel space-y-8">
      <PageHeader
        title="Register organization"
        description="Create an organization and bind its wallet. Registration does not grant access until the organization is approved."
      />

      <form onSubmit={onSubmit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Organization ID"
            value={values.id}
            onChange={(event) => update("id", event.target.value)}
            placeholder="org-amx"
            hint="1–64 characters: letters, digits, - or _"
            autoComplete="off"
            spellCheck={false}
            required
          />
          <Select
            label="Type"
            value={values.type}
            onChange={(event) => update("type", event.target.value)}
            options={[
              { value: "Manufacturer", label: "Manufacturer" },
              { value: "Distributor", label: "Distributor" },
              { value: "Pharmacy", label: "Pharmacy" },
              { value: "Hospital", label: "Hospital" },
            ]}
            required
          />
        </div>
        <Input
          label="Organization name"
          value={values.name}
          onChange={(event) => update("name", event.target.value)}
          placeholder="Apex Manufacturing"
          hint="1–128 characters"
          required
        />
        <Input
          label="Wallet address"
          value={values.wallet}
          onChange={(event) => update("wallet", event.target.value)}
          placeholder="g1…"
          hint="A Gno address beginning with g1. The realm rejects an address already bound to another organization."
          autoComplete="off"
          spellCheck={false}
          required
        />

        <div className="rounded-lg bg-mr-surface-subtle px-4 py-4 ring-1 ring-mr-border">
          <p className="text-caption text-mr-text-subtle">Summary</p>
          <dl className="mt-2.5 space-y-1.5 text-[12.5px]">
            <div className="flex justify-between gap-3">
              <dt className="text-mr-text-muted">Name</dt>
              <dd className="text-mr-text">{values.name || "—"}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-mr-text-muted">Type</dt>
              <dd className="text-mr-text">{values.type}</dd>
            </div>
            <div className="flex justify-between gap-3">
              <dt className="text-mr-text-muted">Wallet</dt>
              <dd className="break-all font-mono text-[12px] text-mr-text">
                {values.wallet || "—"}
              </dd>
            </div>
          </dl>
        </div>

        <div className="rounded-lg bg-mr-warning-soft px-4 py-3.5 ring-1 ring-mr-warning/20">
          <p className="text-[12.5px] leading-relaxed text-mr-text-muted">
            This permanently binds the wallet to the organization. It cannot be changed later. The
            realm does not prove the wallet is controlled by the organization. Status starts as
            Pending, and the organization can transact only after approval.
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-mr-border pt-5">
          <Button
            type="submit"
            disabled={tx.busy}
            loading={tx.busy}
            icon={<Send className="h-4 w-4" aria-hidden="true" />}
          >
            Register organization
          </Button>
          <Link
            href="/regulator/organizations"
            className="text-[13px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
          >
            Cancel
          </Link>
        </div>
      </form>

      <TxStatusPanel state={tx.state} />

      {confirmedState ? (
        <Notice tone="info" title="Organization registered">
          <p className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-mr-success" aria-hidden="true" />
            <span>
              Confirmed in block {confirmedState.height}. The organization is Pending until approved.{" "}
              <Link
                href={`/regulator/organizations/${encodeURIComponent(values.id.trim())}`}
                className="font-medium underline"
              >
                Open the organization
              </Link>{" "}
              to approve it.
            </span>
          </p>
        </Notice>
      ) : null}
    </div>
  );
}
