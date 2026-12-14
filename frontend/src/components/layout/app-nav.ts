import {
  ArrowLeftRight,
  Boxes,
  Building2,
  LayoutDashboard,
  Layers,
  Package,
  ShieldCheck,
  TriangleAlert,
  type LucideIcon,
} from "lucide-react";
import type { Organization } from "@/lib/types/medrelay";

export interface AppNavItem {
  label: string;
  href: string;
  icon: LucideIcon;
  group: string;
  /** Only show this item to these organization types. */
  roles?: readonly string[];
  /** Only show this item once the organization is Active. */
  requiresActive?: boolean;
  /** Always match this href as the active route (including child routes). */
  exact?: boolean;
}

export const workspaceNav: AppNavItem[] = [
  { label: "Overview", href: "/app", icon: LayoutDashboard, group: "Supply chain", exact: true },
  { label: "Inventory", href: "/app/inventory", icon: Package, group: "Supply chain" },
  { label: "Transfers", href: "/app/transfers", icon: ArrowLeftRight, group: "Supply chain" },
  { label: "Recalls", href: "/app/recalls", icon: TriangleAlert, group: "Supply chain" },
  {
    label: "Products",
    href: "/app/products",
    icon: Boxes,
    group: "Manufacturing",
    roles: ["manufacturer"],
    requiresActive: true,
  },
  {
    label: "Batches",
    href: "/app/batches",
    icon: Layers,
    group: "Manufacturing",
    roles: ["manufacturer"],
    requiresActive: true,
  },
  { label: "Organization", href: "/app/organization", icon: Building2, group: "Account" },
];

export const regulatorNav: AppNavItem[] = [
  { label: "Overview", href: "/regulator", icon: LayoutDashboard, group: "Oversight", exact: true },
  { label: "Organizations", href: "/regulator/organizations", icon: Building2, group: "Oversight" },
  { label: "Recalls", href: "/regulator/recalls", icon: TriangleAlert, group: "Oversight" },
  { label: "Transfers", href: "/regulator/transfers", icon: ArrowLeftRight, group: "Oversight" },
  { label: "Public verification", href: "/verify", icon: ShieldCheck, group: "Public" },
];

export function filterWorkspaceNav(org: Organization): AppNavItem[] {
  const type = org.type.toLowerCase();
  return workspaceNav.filter((item) => {
    if (item.roles && !item.roles.includes(type)) return false;
    if (item.requiresActive && org.status !== "Active") return false;
    return true;
  });
}

export function isNavActive(item: AppNavItem, pathname: string): boolean {
  if (item.exact) return pathname === item.href;
  return pathname === item.href || pathname.startsWith(`${item.href}/`);
}

export function groupNav(items: AppNavItem[]): { group: string; items: AppNavItem[] }[] {
  const groups: { group: string; items: AppNavItem[] }[] = [];
  for (const item of items) {
    const existing = groups.find((entry) => entry.group === item.group);
    if (existing) existing.items.push(item);
    else groups.push({ group: item.group, items: [item] });
  }
  return groups;
}
