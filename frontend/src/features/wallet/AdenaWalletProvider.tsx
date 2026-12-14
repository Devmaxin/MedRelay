"use client";

import {
  createContext,
  useCallback,
  useEffect,
  useMemo,
  useRef,
  useState,
  useSyncExternalStore,
  type ReactNode,
} from "react";
import {
  AdenaError,
  establishConnection,
  fetchAccount,
  getAdenaProvider,
  subscribeToWalletEvents,
  type AdenaAccount,
} from "./adena";
import { checkNetwork, type NetworkStatus } from "./network";

export type WalletPhase = "idle" | "connecting" | "connected" | "error";

export interface WalletContextValue {
  /** Whether `window.adena` is present. */
  available: boolean;
  phase: WalletPhase;
  account: AdenaAccount | null;
  /** Message from the last failed connect or account refresh. */
  error: string | null;
  /** True when the user rejected the last connection request. */
  rejected: boolean;
  network: NetworkStatus;
  /** True when a transaction may be submitted: connected and on the right chain. */
  canTransact: boolean;
  connect: () => Promise<void>;
  disconnect: () => void;
}

export const WalletContext = createContext<WalletContextValue | null>(null);

const APP_NAME = "MedRelay";

/**
 * The extension injects `window.adena` before the app runs in the normal case,
 * but a late injection (or one after a browser restart) is real enough to poll
 * for: reading a property is free, and it lets the UI recover without a reload.
 */
const AVAILABILITY_POLL_MS = 300;
const noProviderOnServer = () => false;

function subscribeToAvailability(onChange: () => void): () => void {
  // Immediate check on subscribe, then poll
  onChange();
  const timer = setInterval(onChange, AVAILABILITY_POLL_MS);
  return () => clearInterval(timer);
}

const readAvailability = () => getAdenaProvider() !== null;

function messageOf(error: unknown): string {
  return error instanceof Error ? error.message : String(error);
}

export function AdenaWalletProvider({ chainId, children }: { chainId: string; children: ReactNode }) {
  const available = useSyncExternalStore(subscribeToAvailability, readAvailability, noProviderOnServer);
  const [phase, setPhase] = useState<WalletPhase>("idle");
  const [account, setAccount] = useState<AdenaAccount | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [rejected, setRejected] = useState(false);

  // One in-flight connect at a time, shared by every caller (header button, the
  // registration form): a second click reuses the pending request instead of
  // opening a second Adena popup.
  const pendingConnect = useRef<Promise<void> | null>(null);

  const loadAccount = useCallback(async () => {
    const next = await fetchAccount();
    setAccount(next);
    setError(null);
    setPhase("connected");
  }, []);

  const connect = useCallback(async () => {
    if (pendingConnect.current) return pendingConnect.current;

    const run = (async () => {
      setPhase("connecting");
      setError(null);
      setRejected(false);
      try {
        await establishConnection(APP_NAME);
        await loadAccount();
      } catch (failure) {
        setAccount(null);
        setPhase("error");
        setRejected(failure instanceof AdenaError && failure.kind === "rejected");
        setError(messageOf(failure));
      } finally {
        pendingConnect.current = null;
      }
    })();

    pendingConnect.current = run;
    return run;
  }, [loadAccount]);

  /**
   * Clears local state only. Adena documents no revoke call, so the domain stays
   * whitelisted inside the wallet until the user removes it there.
   */
  const disconnect = useCallback(() => {
    setAccount(null);
    setError(null);
    setRejected(false);
    setPhase("idle");
  }, []);

  // Immediate client-side check on mount to catch already-connected wallets
  // without waiting for the first poll. Runs once after hydration.
  useEffect(() => {
    if (typeof window === "undefined") return;
    const provider = getAdenaProvider();
    if (!provider) return;

    let cancelled = false;
    fetchAccount()
      .then((restored) => {
        if (!cancelled) {
          setAccount(restored);
          setPhase("connected");
        }
      })
      .catch((failure: unknown) => {
        if (cancelled) return;
        // 1000 / 2000 simply mean "not connected yet"; anything else would be
        // noise shown before the user has asked to connect.
        if (failure instanceof AdenaError && (failure.kind === "rejected" || failure.kind === "not_connected")) return;
        setPhase("idle");
      });
    return () => {
      cancelled = true;
    };
  }, []);

  // Restore an already-whitelisted session when the provider becomes available
  // (e.g., late injection after browser restart). `GetAccount` needs no popup
  // and answers Error 1000 when this domain has not been approved.
  useEffect(() => {
    if (!available) return;
    let cancelled = false;
    fetchAccount()
      .then((restored) => {
        if (!cancelled) {
          setAccount(restored);
          setPhase("connected");
        }
      })
      .catch((failure: unknown) => {
        if (cancelled) return;
        if (failure instanceof AdenaError && (failure.kind === "rejected" || failure.kind === "not_connected")) return;
        setPhase("idle");
      });
    return () => {
      cancelled = true;
    };
  }, [available]);

  // Account and network changes arrive through `adena.On`; the account is
  // re-read rather than trusting the callback's single string. `network` is not
  // passed to the callback (it reports a network name), so the chain ID on the
  // refreshed account is what the guard compares.
  // Subscribe as early as possible once the provider is available.
  useEffect(() => {
    if (!available) return;

    const refresh = () => {
      void loadAccount().catch((failure: unknown) => {
        setAccount(null);
        setPhase("error");
        setError(messageOf(failure));
      });
    };

    return subscribeToWalletEvents({
      onChangedAccount: refresh,
      onChangedNetwork: refresh,
    });
  }, [available, loadAccount]);

  const network = useMemo(() => checkNetwork(chainId, account?.chainId ?? null), [chainId, account?.chainId]);

  const value: WalletContextValue = {
    available,
    phase: available ? phase : "idle",
    account,
    error,
    rejected,
    network,
    canTransact: available && phase === "connected" && account !== null && network.kind === "match",
    connect,
    disconnect,
  };

  return <WalletContext.Provider value={value}>{children}</WalletContext.Provider>;
}
