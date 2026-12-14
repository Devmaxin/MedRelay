"use client";

import Link from "next/link";
import { useState } from "react";
import { ArrowUpRight, Boxes, Plus } from "lucide-react";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { DataTable } from "@/components/ui/Table";
import { PageHeader, SectionHeader } from "@/components/layout/PageHeader";
import { LoadingPanel } from "@/features/shared/PageState";
import { ReadFailure, NotFoundPanel } from "@/features/shared/ReadFailure";
import { BatchStatusBadge } from "@/features/shared/StatusBadges";
import { isBatchExpired } from "@/lib/utils/batch";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { useActiveOrg } from "./useActiveOrg";
import { formatCalendarDate, formatTimestamp } from "@/lib/utils/format";
import type { Batch, Organization, Product } from "@/lib/types/medrelay";
import type { MedRelayReader, ReadResult } from "@/lib/gno/adapter";

interface ProductDetail {
  product: ReadResult<Product>;
  batches: ReadResult<Batch[]>;
  manufacturer: ReadResult<Organization>;
}

async function loadProduct(reader: MedRelayReader, productId: string): Promise<ProductDetail> {
  const product = await reader.getProduct(productId);
  if (product.status !== "ok") {
    return { product, batches: { status: "not_found" }, manufacturer: { status: "not_found" } };
  }
  const [batches, manufacturer] = await Promise.all([
    reader.listBatchesByProduct(product.value.id),
    reader.getOrganization(product.value.manufacturerId),
  ]);
  return { product, batches, manufacturer };
}

export function ProductDetailScreen({ productId }: { productId: string }) {
  const org = useActiveOrg();
  const { reader } = useRealm();
  const resource = useResource(() => loadProduct(reader, productId), productId);
  const [now] = useState(() => Date.now());

  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return (
      <ReadFailure
        result={{ status: "rpc_error", message: resource.state.message }}
        onRetry={resource.reload}
      />
    );
  }

  const { product, batches, manufacturer } = resource.state.data;
  if (product.status === "not_found") {
    return (
      <NotFoundPanel
        title={`No product with ID “${productId}” exists.`}
        description="Check the product ID and the configured chain."
        actionLabel="Refresh"
        onAction={resource.reload}
      />
    );
  }
  if (product.status !== "ok") return <ReadFailure result={product} onRetry={resource.reload} />;

  const record = product.value;
  const isOwner = org?.type === "Manufacturer" && org.id === record.manufacturerId;
  const rows = batches.status === "ok" ? batches.value : [];

  return (
    <div className="space-y-9">
      <PageHeader
        title={record.name}
        description={record.description || "No description recorded for this product."}
        badges={[
          { label: record.code, tone: "neutral" },
          { label: record.status, tone: "success" },
        ]}
        metadata={[
          { label: "Product ID", value: record.id },
          {
            label: "Manufacturer",
            value: manufacturer.status === "ok" ? manufacturer.value.name : record.manufacturerId,
          },
        ]}
        actions={
          isOwner ? (
            <Link
              href={`/app/batches/new?product=${encodeURIComponent(record.id)}`}
              className="inline-flex h-9 items-center gap-1.5 rounded-md bg-mr-text px-4 text-[13px] font-medium text-mr-text-inverse transition-opacity hover:opacity-90"
            >
              <Plus className="h-4 w-4" aria-hidden="true" /> Register batch
            </Link>
          ) : undefined
        }
      />

      <section aria-labelledby="product-record">
        <h2 id="product-record" className="flex items-center gap-2 text-caption text-mr-text-subtle">
          <Boxes className="h-3.5 w-3.5" aria-hidden="true" /> Product record
        </h2>
        <div className="mt-3 max-w-3xl">
          <DefinitionList
            items={[
              { label: "Description", value: record.description || "—" },
              { label: "Product ID", value: record.id, mono: true },
              { label: "Code", value: record.code, mono: true },
              {
                label: "Manufacturer",
                value:
                  manufacturer.status === "ok" ? manufacturer.value.name : record.manufacturerId,
              },
              { label: "Manufacturer ID", value: record.manufacturerId, mono: true },
              { label: "Registered at", value: formatTimestamp(record.registeredAt) },
              { label: "Registered by", value: record.registeredBy, mono: true },
            ]}
          />
        </div>
      </section>

      <section aria-labelledby="product-batches">
        <SectionHeader
          title={`Batches (${rows.length})`}
          description="Every batch registered against this product."
          actions={
            <Link
              href={`/app/batches?product=${encodeURIComponent(record.id)}`}
              className="inline-flex items-center gap-1 text-[12.5px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
            >
              All batches
              <ArrowUpRight className="h-3.5 w-3.5" aria-hidden="true" />
            </Link>
          }
        />
        {batches.status === "not_found" ? (
          <div className="rounded-lg border border-dashed border-mr-border px-5 py-10 text-center">
            <p className="text-[13.5px] font-medium text-mr-text">No batches registered for this product.</p>
            {isOwner ? (
              <p className="mx-auto mt-1 max-w-sm text-[12.5px] text-mr-text-muted">
                Register a batch to seed inventory.
              </p>
            ) : null}
          </div>
        ) : batches.status !== "ok" ? (
          <ReadFailure result={batches} onRetry={resource.reload} />
        ) : (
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
            emptyTitle="No batches registered for this product."
            emptyDescription={isOwner ? "Register a batch to seed inventory." : undefined}
          />
        )}
      </section>
    </div>
  );
}
