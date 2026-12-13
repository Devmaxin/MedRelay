"use client";

import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import { useAdenaWallet } from "./useAdenaWallet";
import { createMedRelayReader, type MedRelayReader } from "@/lib/gno/adapter";
import { getGnoConfig } from "@/lib/config/env";
import {
  createRoleResolver,
  type RoleResolver,
  type WalletRole,
  normalizeAddress,
} from "./role";

/** States the role resolution can be in. */
export type RolePhase =
  | "disconnected"
  | "resolving"
  | "resolved"
  | "unavailable";

export interface RoleContextValue {
  /** Current resolved role. */
  role: WalletRole;
  /** Phase of the resolution process. */
  phase: RolePhase;
  /** Error message if resolution failed or is unavailable. */
  error: string | null;
  /** Trigger a fresh resolution. */
  refresh: () => Promise<void>;
}

/** Internal resolver instance. */
const resolverRef = { current: null as RoleResolver | null };

/** Initialize the resolver once. */
function getResolver(): RoleResolver {
  if (!resolverRef.current) {
    const config = getGnoConfig();
    const reader = createMedRelayReader({
      rpcUrl: config.rpcUrl,
      realmPath: config.realmPath,
    });
    resolverRef.current = createRoleResolver(reader);
  }
  return resolverRef.current;
}

const RoleContext = createContext<RoleContextValue | null>(null);

export function RoleProvider({ children }: { children: ReactNode }) {
  const wallet = useAdenaWallet();
  const resolver = useMemo(() => getResolver(), []);

  const [role, setRole] = useState<WalletRole>({ kind: "disconnected" });
  const [phase, setPhase] = useState<RolePhase>("disconnected");
  const [error, setError] = useState<string | null>(null);

  // Track in-flight resolution to avoid duplicates for the same account.
  const resolvingRef = useRef<{ account: string | null; promise: Promise<void> } | null>(null);
  // Track the account we last resolved for
  const lastResolvedAccountRef = useRef<string | null>(null);
  // The wallet account that is current *right now*. Updated every render so a
  // result from an older wallet can never be applied to the newer one.
  const currentAccountRef = useRef<string | null>(null);
  currentAccountRef.current = wallet.account?.address ? normalizeAddress(wallet.account.address) : null;

  /** Perform role resolution. */
  const doResolve = useCallback(
    async (account: string | null, force = false) => {
      const normalizedAccount = account ? normalizeAddress(account) : null;

      // Reuse an in-flight resolution only when it is for the same account.
      if (
        resolvingRef.current &&
        resolvingRef.current.account === normalizedAccount &&
        !force
      ) {
        return resolvingRef.current.promise;
      }

      if (!force && normalizedAccount === lastResolvedAccountRef.current) {
        return;
      }

      setPhase("resolving");
      setError(null);

      const run = async () => {
        try {
          const result = await resolver.resolve(account);
          // Wallet changed (or disconnected) while this read was in flight:
          // discard the stale result entirely.
          if (currentAccountRef.current !== normalizedAccount) return;
          setRole(result);
          setPhase(result.kind === "unavailable" ? "unavailable" : "resolved");
          if (result.kind === "unavailable") {
            setError(result.reason);
          }
          lastResolvedAccountRef.current = normalizedAccount;
        } catch (err) {
          if (currentAccountRef.current !== normalizedAccount) return;
          setPhase("unavailable");
          const msg = err instanceof Error ? err.message : String(err);
          setError(msg);
          setRole({ kind: "unavailable", reason: msg });
        }
      };

      const promise = run();
      resolvingRef.current = { account: normalizedAccount, promise };
      try {
        await promise;
      } finally {
        if (resolvingRef.current?.promise === promise) {
          resolvingRef.current = null;
        }
      }
    },
    [resolver]
  );

  // Resolve whenever the wallet account changes, and reset whenever the
  // provider disappears. One effect keeps connect/switch/disconnect paths
  // from drifting apart.
  useEffect(() => {
    if (!wallet.available) {
      resolver.invalidate();
      setRole({ kind: "disconnected" });
      setPhase("disconnected");
      setError(null);
      lastResolvedAccountRef.current = null;
      return;
    }
    void doResolve(wallet.account?.address ?? null);
  }, [wallet.available, wallet.account?.address, doResolve, resolver]);

  // Expose refresh function
  const refresh = useCallback(async () => {
    await doResolve(wallet.account?.address ?? null, true);
  }, [wallet.account?.address, doResolve]);

  const value: RoleContextValue = useMemo(() => {
    // If the connected account no longer matches the account the current role
    // was resolved for, the role is stale. Present it as "resolving" so no
    // protected screen can render against the previous wallet, even for the
    // one render before the resolution effect runs.
    const accountKey = wallet.account?.address
      ? normalizeAddress(wallet.account.address)
      : null;
    const isStale = phase === "resolved" && accountKey !== lastResolvedAccountRef.current;
    return {
      role: isStale ? { kind: "resolving" } : role,
      phase: isStale ? "resolving" : phase,
      error,
      refresh,
    };
  }, [role, phase, error, refresh, wallet.account?.address]);

  return <RoleContext.Provider value={value}>{children}</RoleContext.Provider>;
}

export function useRole(): RoleContextValue {
  const ctx = useContext(RoleContext);
  if (!ctx) {
    throw new Error("useRole must be used inside <RoleProvider>");
  }
  return ctx;
}