"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Input, Select } from "@/components/ui/input";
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
    <div className="max-w-3xl space-y-5">
      <div>
        <h1 className="text-h1 text-mr-text">Register organization</h1>
        <p className="mt-1 text-body text-mr-text-muted">
          Create an organization and bind its wallet. Registration does not grant access until the organization is
          approved.
        </p>
      </div>

      <Card>
        <CardHeader>
          <CardTitle>Organization details</CardTitle>
        </CardHeader>
        <CardContent>
          <form onSubmit={onSubmit} className="space-y-4">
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

            <div className="rounded-md border border-mr-border bg-mr-surface-subtle p-3 text-sm">
              <p className="font-medium text-mr-text">Summary</p>
              <dl className="mt-2 grid gap-1 text-mr-text-muted">
                <div className="flex justify-between gap-3">
                  <dt>Name</dt>
                  <dd className="text-mr-text">{values.name || "—"}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>Type</dt>
                  <dd className="text-mr-text">{values.type}</dd>
                </div>
                <div className="flex justify-between gap-3">
                  <dt>Wallet</dt>
                  <dd className="break-all font-mono text-xs text-mr-text">{values.wallet || "—"}</dd>
                </div>
              </dl>
            </div>

            <div className="rounded-md border border-mr-warning/20 bg-mr-warning-soft p-3 text-sm text-mr-text-muted">
              This permanently binds the wallet to the organization. The wallet cannot be changed later. The realm does
              not prove the wallet is controlled by the organization.
            </div>

            <div className="flex flex-wrap items-center gap-3">
              <Button type="submit" disabled={tx.busy} loading={tx.busy} icon={<Send aria-hidden className="size-4" />}>
                Register organization
              </Button>
              <Link href="/regulator/organizations" className="text-sm font-medium text-mr-text-muted hover:underline">
                Cancel
              </Link>
            </div>
          </form>
        </CardContent>
      </Card>

      <TxStatusPanel state={tx.state} />

      {confirmedState ? (
        <Notice tone="info" title="Organization registered">
          <p className="flex items-start gap-2">
            <CheckCircle2 aria-hidden className="mt-0.5 size-4 shrink-0 text-mr-success" />
            <span>
              Confirmed in block {confirmedState.height}. The organization is Pending until approved.{" "}
              <Link href={`/regulator/organizations/${encodeURIComponent(values.id.trim())}`} className="font-medium underline">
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
