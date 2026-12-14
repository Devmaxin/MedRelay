"use client";

import { useState, type FormEvent } from "react";
import Link from "next/link";
import { CheckCircle2, Send } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input, Select } from "@/components/ui/input";
import { PageHeader } from "@/components/layout/PageHeader";
import { TxStatusPanel } from "@/features/blockchain/TxStatusPanel";
import { useRealmTx } from "@/features/blockchain/useRealmTx";
import { buildRegisterBatchWriteMessage } from "@/features/blockchain/writes";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure } from "@/features/shared/ReadFailure";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { useActiveOrg } from "./useActiveOrg";
import { isCalendarDate } from "@/features/blockchain/batchRegistration";
import { formatCalendarDate } from "@/lib/utils/format";
import type { BatchVerification, Product } from "@/lib/types/medrelay";

const emptyForm = {
  batchId: "",
  productId: "",
  lotNumber: "",
  manufactureDate: "",
  expiryDate: "",
  quantity: "",
};

export function NewBatchScreen() {
  const org = useActiveOrg();
  const { config, reader } = useRealm();
  const [values, setValues] = useState(emptyForm);
  const products = useResource(
    () =>
      org && org.type === "Manufacturer"
        ? reader.listProductsByManufacturer(org.id)
        : Promise.resolve({ status: "ok" as const, value: [] as Product[] }),
    org?.id ?? "",
  );

  const blocker = !org
    ? "No organization identity."
    : org.type !== "Manufacturer"
      ? "Only a manufacturer can register batches."
      : org.status !== "Active"
        ? `Your organization is ${org.status}; writes require an active organization.`
        : null;

  const tx = useRealmTx<BatchVerification>({
    blocker,
    build: (caller) => {
      if (!org) throw new Error("No organization identity.");
      if (!values.productId) throw new Error("Choose a product.");
      if (!isCalendarDate(values.manufactureDate))
        throw new Error("Manufacture date must be a real date in YYYY-MM-DD form.");
      if (!isCalendarDate(values.expiryDate))
        throw new Error("Expiry date must be a real date in YYYY-MM-DD form.");
      const manufacture = new Date(`${values.manufactureDate}T00:00:00Z`).getTime();
      const expiry = new Date(`${values.expiryDate}T00:00:00Z`).getTime();
      const today = new Date();
      const todayUtc = Date.UTC(today.getUTCFullYear(), today.getUTCMonth(), today.getUTCDate());
      if (manufacture > todayUtc) throw new Error("Manufacture date cannot be in the future (UTC).");
      if (expiry <= manufacture) throw new Error("Expiry date must be after the manufacture date.");
      return buildRegisterBatchWriteMessage(
        { caller, realmPath: config.realmPath },
        {
          id: values.batchId,
          productId: values.productId,
          lotNumber: values.lotNumber,
          manufactureDate: values.manufactureDate,
          expiryDate: values.expiryDate,
          quantity: values.quantity,
        },
      );
    },
    readBack: (realmReader) => realmReader.getBatchVerification(values.batchId.trim()),
  });

  function update(name: keyof typeof values, value: string) {
    setValues((current) => ({ ...current, [name]: value }));
  }

  function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    void tx.submit();
  }

  if (!org)
    return (
      <Notice tone="warning" title="No organization identity">
        The workspace could not resolve your organization.
      </Notice>
    );
  if (org.type !== "Manufacturer") {
    return (
      <Notice tone="neutral" title="Batches are registered by manufacturers">
        Your organization cannot register batches.
      </Notice>
    );
  }
  if (products.state.kind === "loading") return <LoadingPanel label="Reading your products…" />;
  const productResult = products.state.kind === "ok" ? products.state.data : null;
  if (products.state.kind === "error") {
    return (
      <ReadFailure
        result={{ status: "rpc_error", message: products.state.message }}
        onRetry={products.reload}
      />
    );
  }
  if (productResult && productResult.status !== "ok" && productResult.status !== "not_found") {
    return <ReadFailure result={productResult} onRetry={products.reload} />;
  }
  const productList = productResult && productResult.status === "ok" ? productResult.value : [];

  if (productList.length === 0) {
    return (
      <Notice tone="warning" title="Register a product first">
        A batch must belong to one of your products.{" "}
        <Link href="/app/products/new" className="font-medium underline">
          Register a product
        </Link>{" "}
        before registering a batch.
      </Notice>
    );
  }

  const confirmedState = tx.state.kind === "confirmed" ? tx.state : null;

  return (
    <div className="container-form-panel space-y-8">
      <PageHeader
        title="Register batch"
        description="The batch and its initial inventory are created atomically. Dates are UTC calendar dates."
      />

      <form onSubmit={onSubmit} className="space-y-5">
        <div className="grid gap-4 sm:grid-cols-2">
          <Input
            label="Batch ID"
            value={values.batchId}
            onChange={(event) => update("batchId", event.target.value)}
            placeholder="batch-amx-007"
            hint="Globally unique; letters, digits, - or _"
            autoComplete="off"
            spellCheck={false}
            required
          />
          <Input
            label="Lot number"
            value={values.lotNumber}
            onChange={(event) => update("lotNumber", event.target.value)}
            placeholder="LOT-B7"
            hint="Unique within the product"
            autoComplete="off"
            spellCheck={false}
            required
          />
        </div>

        <Select
          label="Product"
          value={values.productId}
          onChange={(event) => update("productId", event.target.value)}
          placeholder="Choose a product"
          options={productList.map((product) => ({
            value: product.id,
            label: `${product.name} (${product.id})`,
          }))}
          required
        />

        <div className="grid gap-4 sm:grid-cols-3">
          <Input
            label="Manufacture date"
            type="date"
            value={values.manufactureDate}
            onChange={(event) => update("manufactureDate", event.target.value)}
            hint="Not in the future"
            required
          />
          <Input
            label="Expiry date"
            type="date"
            value={values.expiryDate}
            onChange={(event) => update("expiryDate", event.target.value)}
            hint="After manufacture"
            required
          />
          <Input
            label="Initial quantity"
            type="number"
            min={1}
            step={1}
            value={values.quantity}
            onChange={(event) => update("quantity", event.target.value)}
            placeholder="1000"
            hint="Seeds your inventory"
            required
          />
        </div>

        <div className="rounded-lg bg-mr-surface-subtle px-4 py-3.5 ring-1 ring-mr-border">
          <p className="text-caption text-mr-text-subtle">Preview</p>
          <p className="mt-1.5 text-[13px] leading-relaxed text-mr-text-muted">
            {values.productId || "No product"} · lot {values.lotNumber || "—"} ·{" "}
            {values.manufactureDate ? formatCalendarDate(values.manufactureDate) : "—"} →{" "}
            {values.expiryDate ? formatCalendarDate(values.expiryDate) : "—"} ·{" "}
            {values.quantity ? Number(values.quantity).toLocaleString("en-US") : "—"} units
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-x-5 gap-y-3 border-t border-mr-border pt-5">
          <Button
            type="submit"
            disabled={tx.busy}
            loading={tx.busy}
            icon={<Send className="h-4 w-4" aria-hidden="true" />}
          >
            Register batch
          </Button>
          <Link
            href="/app/batches"
            className="text-[13px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
          >
            Cancel
          </Link>
        </div>
        {tx.blocker ? <p className="text-[12.5px] text-mr-warning">{tx.blocker}</p> : null}
      </form>

      <TxStatusPanel state={tx.state} />

      {confirmedState ? (
        <Notice tone="info" title="Batch registered">
          <p className="flex items-start gap-2">
            <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-mr-success" aria-hidden="true" />
            <span>
              Confirmed in block {confirmedState.height}.{" "}
              <Link
                href={`/app/batches/${encodeURIComponent(values.batchId.trim())}`}
                className="font-medium underline"
              >
                Open the batch
              </Link>{" "}
              or{" "}
              <Link
                href={`/verify/${encodeURIComponent(values.batchId.trim())}`}
                className="font-medium underline"
              >
                view its public record
              </Link>
              .
            </span>
          </p>
        </Notice>
      ) : null}
    </div>
  );
}
