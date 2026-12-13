"use client";

import { useRole } from "@/features/wallet/RoleProvider";
import type { Organization } from "@/lib/types/medrelay";

/**
 * The connected organization, or null when this screen is somehow rendered
 * without one. The workspace layout already gates non-organizations and
 * non-active statuses; this hook exists for type safety, not for access.
 */
export function useActiveOrg(): Organization | null {
  const { role, phase } = useRole();
  if (phase !== "resolved" || role.kind !== "organization") return null;
  return role.org;
}
