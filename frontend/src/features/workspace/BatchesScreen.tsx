"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Layers, Plus, Search } from "lucide-react";
import { Input, Select } from "@/components/ui/input";
import { DataTable } from "@/components/ui/Table";
import { PageHeader } from "@/components/layout/PageHeader";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure } from "@/features/shared/ReadFailure";
import { TraversalNotice } from "@/features/shared/TraversalNotice";
import { BatchStatusBadge } from "@/features/shared/StatusBadges";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { useActiveOrg } from "./useActiveOrg";
import { isBatchExpired } from "@/lib/utils/batch";
import { loadManufacturerBatches } from "@/lib/gno/derived";
import { formatCalendarDate, formatTimestamp } from "@/lib/utils/format";
import type { Batch } from "@/lib/types/medrelay";

export function BatchesScreen({ initialProductId = "" }: { initialProductId?: string }) {
  const org = useActiveOrg();
  const { reader } = useRealm();
  const resource = useResource(
    () =>
      org && org.type === "Manufacturer" ? loadManufacturerBatches(reader, org.id) : Promise.resolve(null),
    org?.id ?? "",
  );
  const [search, setSearch] = useState("");
  const [productFilter, setProductFilter] = useState(initialProductId);
  const [statusFilter, setStatusFilter] = useState("all");

  const [now] = useState(() => Date.now());

  const data = resource.state.kind === "ok" ? resource.state.data : null;

  const rows = useMemo(() => {
    if (!data) return [];
    const query = search.trim().toLowerCase();
    return data.batches
      .filter((batch) => {
        if (productFilter && batch.productId !== productFilter) return false;
        if (
          query &&
          !batch.id.toLowerCase().includes(query) &&
          !batch.lotNumber.toLowerCase().includes(query)
        )
          return false;
        if (statusFilter === "recalled" && !batch.recalled) return false;
        if (statusFilter === "expired" && (!isBatchExpired(batch.expiryDate, now) || batch.recalled))
          return false;
        if (statusFilter === "valid" && (batch.recalled || isBatchExpired(batch.expiryDate, now)))
          return false;
        return true;
      })
      .sort((a, b) => timestamp(b.registeredAt) - timestamp(a.registeredAt));
  }, [data, search, productFilter, statusFilter, now]);

  const productName = new Map<string, string>();
  if (data) {
    for (const product of data.products) productName.set(product.id, product.name);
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
        Your organization is a {org.type}. Held batches appear in inventory.{" "}
        <Link href="/app/inventory" className="font-medium underline">
          Open inventory
        </Link>
      </Notice>
    );
  }

  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return (
      <ReadFailure
        result={{ status: "rpc_error", message: resource.state.message }}
        onRetry={resource.reload}
      />
    );
  }
  if (!data)
    return (
      <Notice tone="warning" title="Product list unavailable">
        The manufacturer&apos;s product list could not be read.
      </Notice>
    );
  if (data.productResult.status === "not_found") {
    return (
      <Notice tone="warning" title="Product list unavailable">
        The realm returned no product list. This is not the same as an empty registry; retry before
        assuming there are no products.
      </Notice>
    );
  }
  if (data.productResult.status !== "ok")
    return <ReadFailure result={data.productResult} onRetry={resource.reload} />;

  return (
    <div className="space-y-7">
      <PageHeader
        title="Batches"
        description={`${data.batches.length} batch${data.batches.length === 1 ? "" : "es"} across ${data.products.length} product${data.products.length === 1 ? "" : "s"}.`}
        actions={
          <Link
            href="/app/batches/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-mr-text px-4 text-[13px] font-medium text-mr-text-inverse transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Register batch
          </Link>
        }
      />

      <TraversalNotice report={data.report} />

      <div className="flex flex-col gap-3 lg:flex-row lg:items-end">
        <div className="relative flex-1">
          <Search
            className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mr-text-subtle"
            aria-hidden="true"
          />
          <Input
            placeholder="Search batch ID or lot"
            value={search}
            onChange={(event) => setSearch(event.target.value)}
            aria-label="Search batches"
            className="pl-9"
          />
        </div>
        <div className="lg:w-60">
          <Select
            label="Product"
            value={productFilter}
            onChange={(event) => setProductFilter(event.target.value)}
            options={[
              { value: "", label: "All products" },
              ...data.products.map((product) => ({ value: product.id, label: product.name })),
            ]}
          />
        </div>
        <div className="lg:w-52">
          <Select
            label="Status"
            value={statusFilter}
            onChange={(event) => setStatusFilter(event.target.value)}
            options={[
              { value: "all", label: "All statuses" },
              { value: "valid", label: "Valid (not recalled, in date)" },
              { value: "recalled", label: "Recalled" },
              { value: "expired", label: "Expired" },
            ]}
          />
        </div>
      </div>

      <DataTable<Batch>
        columns={[
          {
            key: "batch",
            header: "Batch",
            render: (batch) => (
              <Link
                href={`/app/batches/${encodeURIComponent(batch.id)}`}
                className="font-mono text-[12px] text-mr-text underline-offset-4 hover:underline"
              >
                {batch.id}
              </Link>
            ),
          },
          {
            key: "product",
            header: "Product",
            render: (batch) =>
              productName.get(batch.productId) ?? (
                <span className="font-mono text-[12px]">{batch.productId}</span>
              ),
          },
          {
            key: "lot",
            header: "Lot",
            render: (batch) => <span className="font-mono text-[12px]">{batch.lotNumber}</span>,
          },
          {
            key: "manufacture",
            header: "Manufacture",
            render: (batch) => formatCalendarDate(batch.manufactureDate),
          },
          {
            key: "expiry",
            header: "Expiry",
            render: (batch) => formatCalendarDate(batch.expiryDate),
          },
          {
            key: "quantity",
            header: "Initial quantity",
            align: "right",
            render: (batch) => batch.initialQuantity.toLocaleString("en-US"),
          },
          {
            key: "status",
            header: "Status",
            render: (batch) => (
              <BatchStatusBadge
                recalled={batch.recalled}
                expired={isBatchExpired(batch.expiryDate, now)}
              />
            ),
          },
          {
            key: "registered",
            header: "Registered",
            render: (batch) => (
              <span className="whitespace-nowrap">{formatTimestamp(batch.registeredAt)}</span>
            ),
          },
        ]}
        data={rows}
        keyExtractor={(batch) => batch.id}
        emptyTitle={
          data.batches.length === 0 ? "No batches registered yet." : "No batches match these filters."
        }
        emptyDescription={
          data.batches.length === 0
            ? "Register a batch to seed inventory."
            : "Clear the filters to see every batch."
        }
      />

      <p className="flex items-center gap-2 border-t border-mr-border pt-4 text-[12px] leading-relaxed text-mr-text-subtle">
        <Layers className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> Expiry badges are a UI
        derivation from the recorded date. Recall status comes from the batch record.
      </p>
    </div>
  );
}

function timestamp(iso: string | null): number {
  if (!iso) return 0;
  const value = new Date(iso).getTime();
  return Number.isNaN(value) ? 0 : value;
}
