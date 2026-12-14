"use client";

import { useState } from "react";
import Link from "next/link";
import { Boxes, Plus, Search } from "lucide-react";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { DataTable } from "@/components/ui/Table";
import { PageHeader } from "@/components/layout/PageHeader";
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

  if (!org)
    return (
      <Notice tone="warning" title="No organization identity">
        The workspace could not resolve your organization.
      </Notice>
    );

  if (org.type !== "Manufacturer") {
    return (
      <Notice tone="neutral" title="Products are registered by manufacturers">
        Your organization is a {org.type}. You can view products through batches and inventory.{" "}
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
  const result = resource.state.data;
  if (result.status === "not_found") {
    return (
      <div className="space-y-8">
        <PageHeader
          title="Products"
          description={`Products registered by ${org.name}.`}
        />
        <Notice tone="warning" title="The realm returned no product list">
          This is not the same as an empty registry; retry before assuming there are no products.
        </Notice>
      </div>
    );
  }
  if (result.status !== "ok") return <ReadFailure result={result} onRetry={resource.reload} />;

  const query = search.trim().toLowerCase();
  const filtered = query
    ? result.value.filter(
        (product) =>
          product.name.toLowerCase().includes(query) ||
          product.id.toLowerCase().includes(query) ||
          product.code.toLowerCase().includes(query),
      )
    : result.value;

  return (
    <div className="space-y-7">
      <PageHeader
        title="Products"
        description={`${result.value.length} product${result.value.length === 1 ? "" : "s"} registered by ${org.name}.`}
        actions={
          <Link
            href="/app/products/new"
            className="inline-flex h-9 items-center gap-1.5 rounded-md bg-mr-text px-4 text-[13px] font-medium text-mr-text-inverse transition-opacity hover:opacity-90"
          >
            <Plus className="h-4 w-4" aria-hidden="true" /> Register product
          </Link>
        }
      />

      <div className="relative max-w-sm">
        <Search
          className="pointer-events-none absolute left-3 top-1/2 h-4 w-4 -translate-y-1/2 text-mr-text-subtle"
          aria-hidden="true"
        />
        <Input
          placeholder="Search by name, ID, or code"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
          aria-label="Search products"
          className="pl-9"
        />
      </div>

      <DataTable<Product>
        columns={[
          {
            key: "name",
            header: "Product",
            render: (product) => (
              <div>
                <Link
                  href={`/app/products/${encodeURIComponent(product.id)}`}
                  className="font-medium text-mr-text underline-offset-4 hover:underline"
                >
                  {product.name}
                </Link>
                <p className="text-[12px] text-mr-text-muted">
                  {product.description || "No description"}
                </p>
              </div>
            ),
          },
          {
            key: "id",
            header: "Product ID",
            render: (product) => <span className="font-mono text-[12px]">{product.id}</span>,
          },
          {
            key: "code",
            header: "Code",
            render: (product) => <span className="font-mono text-[12px]">{product.code}</span>,
          },
          {
            key: "status",
            header: "Status",
            render: (product) => <Badge tone="success">{product.status}</Badge>,
          },
          {
            key: "registered",
            header: "Registered",
            render: (product) => (
              <span className="whitespace-nowrap">{formatTimestamp(product.registeredAt)}</span>
            ),
          },
          {
            key: "actions",
            header: "Actions",
            render: (product) => (
              <Link
                href={`/app/products/${encodeURIComponent(product.id)}`}
                className="text-[12.5px] font-medium text-mr-text transition-colors hover:text-mr-brand-text"
              >
                View
              </Link>
            ),
          },
        ]}
        data={filtered}
        keyExtractor={(product) => product.id}
        emptyTitle={search ? "No product matches that search." : "No products registered yet."}
        emptyDescription={
          search
            ? "Clear the search to see every product."
            : "Register a product before adding its first batch."
        }
      />

      <p className="flex items-center gap-2 border-t border-mr-border pt-4 text-[12px] leading-relaxed text-mr-text-subtle">
        <Boxes className="h-3.5 w-3.5 shrink-0" aria-hidden="true" /> Product lifecycle status is only
        “Registered”; there is no edit or delete.
      </p>
    </div>
  );
}
