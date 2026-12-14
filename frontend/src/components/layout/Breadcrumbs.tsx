"use client";

import { cn } from "@/lib/utils/cn";
import Link from "next/link";
import { ChevronRight } from "lucide-react";

interface BreadcrumbItem {
  label: string;
  href?: string;
}

interface BreadcrumbsProps {
  items: BreadcrumbItem[];
  className?: string;
  separator?: React.ReactNode;
}

export function Breadcrumbs({
  items,
  className,
  separator = <ChevronRight className="h-3 w-3 flex-none" aria-hidden="true" />,
}: BreadcrumbsProps) {
  return (
    <nav className={cn("min-w-0", className)} aria-label="Breadcrumb">
      <ol className="flex min-w-0 items-center gap-1.5">
        {items.map((item, index) => {
          const isLast = index === items.length - 1;
          return (
            <li key={`${item.href ?? "current"}-${index}`} className="flex min-w-0 items-center gap-1.5">
              {index > 0 && <span className="flex-none text-mr-border-strong">{separator}</span>}
              {item.href ? (
                <Link
                  href={item.href}
                  className="truncate text-[12.5px] text-mr-text-muted transition-colors hover:text-mr-text"
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.label}
                </Link>
              ) : (
                <span
                  className={cn(
                    "truncate text-[12.5px]",
                    isLast ? "font-medium text-mr-text" : "text-mr-text-muted"
                  )}
                  aria-current={isLast ? "page" : undefined}
                >
                  {item.label}
                </span>
              )}
            </li>
          );
        })}
      </ol>
    </nav>
  );
}

function humanize(segment: string): string {
  const decoded = decodeURIComponent(segment);
  if (decoded.length > 32) return decoded;
  const spaced = decoded.replace(/[-_]/g, " ");
  return spaced.charAt(0).toUpperCase() + spaced.slice(1);
}

function buildItems(root: { label: string; href: string }, currentPath: string, rootSegment: string) {
  const segments = currentPath.split("/").filter(Boolean);
  const items: BreadcrumbItem[] = [{ label: root.label, href: root.href }];
  let currentHref = root.href;

  segments.forEach((segment, index) => {
    if (segment === rootSegment) return;
    currentHref += `/${segment}`;
    const isLast = index === segments.length - 1;
    items.push({ label: humanize(segment), href: isLast ? undefined : currentHref });
  });

  return items;
}

export function WorkspaceBreadcrumbs({ currentPath }: { currentPath: string }) {
  return <Breadcrumbs items={buildItems({ label: "Workspace", href: "/app" }, currentPath, "app")} />;
}

export function RegulatorBreadcrumbs({ currentPath }: { currentPath: string }) {
  return (
    <Breadcrumbs
      items={buildItems({ label: "Regulator", href: "/regulator" }, currentPath, "regulator")}
    />
  );
}

export function PublicBreadcrumbs({ currentPath }: { currentPath: string }) {
  const segments = currentPath.split("/").filter(Boolean);
  const items: BreadcrumbItem[] = [
    { label: "Public", href: "/" },
    { label: "Verify", href: "/verify" },
  ];

  if (segments[0] === "verify" && segments[1]) {
    items.push({ label: humanize(segments[1]), href: undefined });
  }

  return <Breadcrumbs items={items} />;
}
