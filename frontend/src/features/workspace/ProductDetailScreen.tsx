"use client";

import Link from "next/link";
import { useState } from "react";
import { Boxes, Package, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { DefinitionList } from "@/components/ui/DefinitionList";
import { DataTable } from "@/components/ui/Table";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure, NotFoundPanel } from "@/features/shared/ReadFailure";
import { BatchStatusBadge, ProductStatusBadge } from "@/features/shared/StatusBadges";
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
    return <ReadFailure result={{ status: "rpc_error", message: resource.state.message }} onRetry={resource.reload} />;
  }

  const { product, batches, manufacturer } = resource.state.data;
  if (product.status === "not_found") {
    return <NotFoundPanel title={`No product with ID “${productId}” exists.`} description="Check the product ID and the configured chain." actionLabel="Refresh" onAction={resource.reload} />;
  }
  if (product.status !== "ok") return <ReadFailure result={product} onRetry={resource.reload} />;

  const record = product.value;
  const isOwner = org?.type === "Manufacturer" && org.id === record.manufacturerId;
  const rows = batches.status === "ok" ? batches.value : [];

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-start sm:justify-between">
        <div>
          <p className="text-caption text-mr-text-muted">Product</p>
          <h1 className="mt-1 text-h1 text-mr-text">{record.name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2">
            <Badge tone="brand">{record.code}</Badge>
            <ProductStatusBadge status={record.status} />
            <span className="font-mono text-xs text-mr-text-muted">{record.id}</span>
          </div>
        </div>
        {isOwner ? (
          <Link href="/app/batches/new" className="inline-flex h-9 items-center gap-1.5 rounded-md bg-mr-brand-strong px-4 text-sm font-medium text-white hover:bg-mr-brand-hover">
            <Plus aria-hidden className="size-4" /> Register batch
          </Link>
        ) : null}
      </div>

      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2">
            <Boxes aria-hidden className="size-5 text-mr-text-muted" /> Product record
          </CardTitle>
        </CardHeader>
        <CardContent>
          <DefinitionList
            items={[
              { label: "Description", value: record.description || "—" },
              { label: "Product ID", value: record.id, mono: true },
              { label: "Code", value: record.code, mono: true },
              { label: "Manufacturer", value: manufacturer.status === "ok" ? manufacturer.value.name : record.manufacturerId },
              { label: "Manufacturer ID", value: record.manufacturerId, mono: true },
              { label: "Registered at", value: formatTimestamp(record.registeredAt) },
              { label: "Registered by", value: record.registeredBy, mono: true },
            ]}
          />
        </CardContent>
      </Card>

      <Card>
        <CardHeader className="flex items-center justify-between">
          <CardTitle className="flex items-center gap-2">
            <Package aria-hidden className="size-5 text-mr-text-muted" /> Batches ({rows.length})
          </CardTitle>
          <Link href={`/app/batches?product=${encodeURIComponent(record.id)}`} className="text-sm font-medium text-mr-brand hover:underline">
            All batches
          </Link>
        </CardHeader>
        <CardContent>
          {batches.status === "not_found" ? (
            <p className="text-sm text-mr-text-muted">No batches registered for this product.</p>
          ) : batches.status !== "ok" ? (
            <ReadFailure result={batches} onRetry={resource.reload} />
          ) : (
            <DataTable<Batch>
              columns={[
                {
                  key: "batch",
                  header: "Batch",
                  render: (batch) => (
                    <Link href={`/app/batches/${encodeURIComponent(batch.id)}`} className="font-mono text-xs text-mr-brand hover:underline">
                      {batch.id}
                    </Link>
                  ),
                },
                { key: "lot", header: "Lot", render: (batch) => <span className="font-mono text-xs">{batch.lotNumber}</span> },
                { key: "manufacture", header: "Manufacture", render: (batch) => formatCalendarDate(batch.manufactureDate) },
                { key: "expiry", header: "Expiry", render: (batch) => formatCalendarDate(batch.expiryDate) },
                { key: "quantity", header: "Initial quantity", align: "right", render: (batch) => batch.initialQuantity.toLocaleString("en-US") },
                {
                  key: "status",
                  header: "Status",
                  render: (batch) => (
                    <BatchStatusBadge recalled={batch.recalled} expired={isBatchExpired(batch.expiryDate, now)} />
                  ),
                },
                { key: "registered", header: "Registered", render: (batch) => <span className="whitespace-nowrap">{formatTimestamp(batch.registeredAt)}</span> },
              ]}
              data={rows}
              keyExtractor={(batch) => batch.id}
              emptyTitle="No batches registered for this product."
              emptyDescription={isOwner ? "Register a batch to seed inventory." : undefined}
            />
          )}
        </CardContent>
      </Card>
    </div>
  );
}
