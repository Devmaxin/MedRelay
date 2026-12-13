/**
 * Role resolution for MedRelay.
 *
 * Determines the role of the connected wallet by comparing its address
 * against the regulator address and the organization registry.
 *
 * This module is pure logic — no React, no UI. It can be tested independently.
 */

import type { MedRelayReader, ReadResult } from "@/lib/gno/adapter";
import type { Organization, OrganizationStatus } from "@/lib/types/medrelay";

/** The possible roles a connected wallet can have. */
export type WalletRole =
  | { kind: "regulator" }
  | { kind: "organization"; org: Organization; status: OrganizationStatus }
  | { kind: "unknown" }
  | { kind: "unavailable"; reason: string }
  | { kind: "disconnected" }
  | { kind: "resolving" };

/** Normalizes a Gno address for consistent comparison. */
export function normalizeAddress(address: string): string {
  return address.trim().toLowerCase();
}

/**
 * Resolves the wallet's role.
 *
 * Algorithm (per Phase 3 spec):
 * 1. If no account → disconnected
 * 2. Fetch regulator address via GetRegulator()
 *    - If read fails → unavailable (do not fall back to heuristic)
 *    - If connected address matches regulator → regulator
 * 3. Fetch organization list via ListOrganizations()
 *    - If read fails → unavailable
 *    - Find organization where wallet matches (exact, normalized)
 *    - If found → organization with its status
 *    - If not found → unknown
 *
 * @param reader - The MedRelay reader instance
 * @param accountAddress - The connected wallet address (raw from Adena)
 * @returns The resolved role
 */
export async function resolveRole(
  reader: MedRelayReader,
  accountAddress: string | null
): Promise<WalletRole> {
  if (!accountAddress) {
    return { kind: "disconnected" };
  }

  const normalizedAccount = normalizeAddress(accountAddress);

  // Step 1: Get regulator address
  const regulatorResult = await reader.getRegulator();
  if (regulatorResult.status !== "ok") {
    return {
      kind: "unavailable",
      reason: `Regulator identity read failed: ${regulatorResult.status === "rpc_error" ? "RPC error" : regulatorResult.status === "malformed" ? "Malformed response" : "Not found"}`,
    };
  }

  const regulatorAddress = normalizeAddress(regulatorResult.value);
  if (normalizedAccount === regulatorAddress) {
    return { kind: "regulator" };
  }

  // Step 2: Get organization list
  const orgsResult = await reader.listOrganizations();
  if (orgsResult.status !== "ok") {
    return {
      kind: "unavailable",
      reason: `Organization list read failed: ${orgsResult.status === "rpc_error" ? "RPC error" : orgsResult.status === "malformed" ? "Malformed response" : "Not found"}`,
    };
  }

  const org = orgsResult.value.find(
    (o) => normalizeAddress(o.wallet) === normalizedAccount
  );

  if (!org) {
    return { kind: "unknown" };
  }

  return { kind: "organization", org, status: org.status };
}

/**
 * Creates an in-memory cache for role resolution results.
 * Keyed by normalized account address.
 */
export interface RoleCache {
  get(account: string): WalletRole | undefined;
  set(account: string, role: WalletRole): void;
  clear(account?: string): void;
}

/** Simple in-memory cache implementation. */
export function createRoleCache(): RoleCache {
  const map = new Map<string, WalletRole>();
  return {
    get(account) {
      return map.get(normalizeAddress(account));
    },
    set(account, role) {
      map.set(normalizeAddress(account), role);
    },
    clear(account) {
      if (account) {
        map.delete(normalizeAddress(account));
      } else {
        map.clear();
      }
    },
  };
}

/**
 * Higher-level role resolver with caching and refresh logic.
 */
export interface RoleResolver {
  /** Resolve role for the given account, using cache if available. */
  resolve(account: string | null): Promise<WalletRole>;
  /** Force a fresh resolution, bypassing cache. */
  refresh(account: string | null): Promise<WalletRole>;
  /** Invalidate cache for a specific account or all accounts. */
  invalidate(account?: string): void;
}

export function createRoleResolver(reader: MedRelayReader): RoleResolver {
  const cache = createRoleCache();

  return {
    async resolve(account: string | null): Promise<WalletRole> {
      if (!account) {
        return { kind: "disconnected" };
      }
      const normalized = normalizeAddress(account);
      const cached = cache.get(normalized);
      if (cached) return cached;

      const role = await resolveRole(reader, account);
      cache.set(normalized, role);
      return role;
    },

    async refresh(account: string | null): Promise<WalletRole> {
      if (!account) return { kind: "disconnected" };
      cache.clear(account);
      return this.resolve(account);
    },

    invalidate(account?: string): void {
      cache.clear(account);
    },
  };
}