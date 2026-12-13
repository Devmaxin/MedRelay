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

export function Breadcrumbs({ items, className, separator = <ChevronRight className="h-4 w-4 flex-shrink-0" /> }: BreadcrumbsProps) {
  return (
    <nav className={cn("flex items-center gap-1.5 text-sm", className)} aria-label="Breadcrumb">
      <ol className="flex items-center gap-1.5">
        {items.map((item, index) => (
          <li key={index} className="flex items-center gap-1.5">
            {index > 0 && (
              <span className="text-mr-text-subtle flex-shrink-0" aria-hidden="true">
                {separator}
              </span>
            )}
            {item.href ? (
              <Link
                href={item.href}
                className="text-mr-text-muted hover:text-mr-brand transition-colors truncate max-w-[200px]"
                aria-current={index === items.length - 1 ? "page" : undefined}
              >
                {item.label}
              </Link>
            ) : (
              <span
                className={cn(
                  "truncate max-w-[200px]",
                  index === items.length - 1 ? "text-mr-text font-medium" : "text-mr-text-muted"
                )}
                aria-current={index === items.length - 1 ? "page" : undefined}
              >
                {item.label}
              </span>
            )}
          </li>
        ))}
      </ol>
    </nav>
  );
}

export function WorkspaceBreadcrumbs({ currentPath }: { currentPath: string }) {
  const segments = currentPath.split("/").filter(Boolean);
  const items: { label: string; href?: string }[] = [
    { label: "Workspace", href: "/app" },
  ];

  let currentHref = "/app";
  for (let i = 0; i < segments.length; i++) {
    if (segments[i] === "app") continue;
    currentHref += `/${segments[i]}`;
    items.push({
      label: segments[i].charAt(0).toUpperCase() + segments[i].slice(1),
      href: i === segments.length - 1 ? undefined : currentHref,
    });
  }

  return <Breadcrumbs items={items} />;
}

export function RegulatorBreadcrumbs({ currentPath }: { currentPath: string }) {
  const segments = currentPath.split("/").filter(Boolean);
  const items: { label: string; href?: string }[] = [
    { label: "Regulator", href: "/regulator" },
  ];

  let currentHref = "/regulator";
  for (let i = 0; i < segments.length; i++) {
    if (segments[i] === "regulator") continue;
    currentHref += `/${segments[i]}`;
    items.push({
      label: segments[i].charAt(0).toUpperCase() + segments[i].slice(1),
      href: i === segments.length - 1 ? undefined : currentHref,
    });
  }

  return <Breadcrumbs items={items} />;
}

export function PublicBreadcrumbs({ currentPath }: { currentPath: string }) {
  const segments = currentPath.split("/").filter(Boolean);
  const items: { label: string; href?: string }[] = [
    { label: "Verify", href: "/verify" },
  ];

  if (segments[0] === "verify" && segments[1]) {
    items.push({
      label: segments[1],
      href: undefined,
    });
  }

  return <Breadcrumbs items={items} />;
}