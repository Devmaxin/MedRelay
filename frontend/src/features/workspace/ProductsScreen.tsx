"use client";

import { useMemo, useState } from "react";
import Link from "next/link";
import { Boxes, Plus } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/Table";
import { LoadingPanel, Notice } from "@/features/shared/PageState";
import { ReadFailure } from "@/features/shared/ReadFailure";
import { useRealm } from "@/features/shared/useRealm";
import { useResource } from "@/features/shared/useResource";
import { useActiveOrg } from "./useActiveOrg";
import { formatTimestamp } from "@/lib/utils/format";
import type { Product } from "@/lib/types/medrelay";

export function ProductsScreen() {
  const org = useActiveOrg();
  const { reader } = useRealm();
  const resource = useResource(
    () =>
      org && org.type === "Manufacturer"
        ? reader.listProductsByManufacturer(org.id)
        : Promise.resolve({ status: "ok" as const, value: [] as Product[] }),
    org?.id ?? "",
  );
  const [search, setSearch] = useState("");

  if (!org) return <Notice tone="warning" title="No organization identity">The workspace could not resolve your organization.</Notice>;

  if (org.type !== "Manufacturer") {
    return (
      <Notice tone="neutral" title="Products are registered by manufacturers">
        Your organization is a {org.type}. You can view products through batches and inventory.{" "}
        <Link href="/app/inventory" className="font-medium underline">Open inventory</Link>
      </Notice>
    );
  }

  if (resource.state.kind === "loading") return <LoadingPanel />;
  if (resource.state.kind === "error") {
    return <ReadFailure result={{ status: "rpc_error", message: resource.state.message }} onRetry={resource.reload} />;
  }
  const result = resource.state.data;
  if (result.status === "not_found") {
    return (
      <Card>
        <CardContent className="py-8 text-sm text-mr-text-muted">
          The realm returned no product list. This is not the same as an empty registry; retry before assuming there are no products.
        </CardContent>
      </Card>
    );
  }
  if (result.status !== "ok") return <ReadFailure result={result} onRetry={resource.reload} />;

  const filtered = result.value.filter((product) => {
    const query = search.trim().toLowerCase();
    if (!query) return true;
    return (
      product.name.toLowerCase().includes(query) ||
      product.id.toLowerCase().includes(query) ||
      product.code.toLowerCase().includes(query)
    );
  });

  return (
    <div className="space-y-5">
      <div className="flex flex-col gap-3 sm:flex-row sm:items-end sm:justify-between">
        <div>
          <h1 className="text-h1 text-mr-text">Products</h1>
          <p className="mt-1 text-body text-mr-text-muted">
            {result.value.length} product{result.value.length === 1 ? "" : "s"} registered by {org.name}.
          </p>
        </div>
        <Link href="/app/products/new" className="inline-flex h-9 items-center gap-1.5 rounded-md bg-mr-brand-strong px-4 text-sm font-medium text-white hover:bg-mr-brand-hover">
          <Plus aria-hidden className="size-4" /> Register product
        </Link>
      </div>

      <Input
        placeholder="Search by name, ID, or code"
        value={search}
        onChange={(event) => setSearch(event.target.value)}
        aria-label="Search products"
        className="max-w-sm"
      />

      <DataTable<Product>
        columns={[
          {
            key: "name",
            header: "Product",
            render: (product) => (
              <div>
                <Link href={`/app/products/${encodeURIComponent(product.id)}`} className="font-medium text-mr-brand hover:underline">
                  {product.name}
                </Link>
                <p className="text-xs text-mr-text-muted">{product.description || "No description"}</p>
              </div>
            ),
          },
          { key: "id", header: "Product ID", render: (product) => <span className="font-mono text-xs">{product.id}</span> },
          { key: "code", header: "Code", render: (product) => <span className="font-mono text-xs">{product.code}</span> },
          { key: "status", header: "Status", render: (product) => <Badge tone="success">{product.status}</Badge> },
          { key: "registered", header: "Registered", render: (product) => <span className="whitespace-nowrap">{formatTimestamp(product.registeredAt)}</span> },
          {
            key: "actions",
            header: "Actions",
            render: (product) => (
              <Link href={`/app/products/${encodeURIComponent(product.id)}`} className="text-sm font-medium text-mr-brand hover:underline">
                View
              </Link>
            ),
          },
        ]}
        data={filtered}
        keyExtractor={(product) => product.id}
        emptyTitle={search ? "No product matches that search." : "No products registered yet."}
        emptyDescription={search ? "Clear the search to see every product." : "Register a product before adding its first batch."}
      />

      <p className="flex items-center gap-2 text-xs text-mr-text-muted">
        <Boxes aria-hidden className="size-3.5" /> Product lifecycle status is only “Registered”; there is no edit or delete.
      </p>
    </div>
  );
}
