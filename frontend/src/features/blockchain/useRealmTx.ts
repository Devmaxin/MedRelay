"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { getGnoConfig } from "@/lib/config/env";
import { createMedRelayReader, type ReadResult } from "@/lib/gno/adapter";
import type { MedRelayReader } from "@/lib/gno/adapter";
import { useAdenaWallet } from "@/features/wallet/useAdenaWallet";
import { describeNetworkStatus } from "@/features/wallet/network";
import { AdenaError, submitRealmCall, type AdenaContractMessage } from "@/features/wallet/adena";
import { waitForTx } from "./tx";

/**
 * A write's lifecycle, with confirmation tied to a block and a read-back.
 *
 * The wallet returning a hash only proves the transaction was broadcast. The
 * `confirmed` state is set only after the node reports the transaction in a
 * block; the read-back is shown separately so a stale node cannot turn a
 * confirmed write into an invented success record.
 */
export type RealmTxState<T> =
  | { kind: "idle" }
  | { kind: "awaiting_wallet" }
  | { kind: "submitted"; hash: string }
  | {
      kind: "confirmed";
      hash: string;
      height: string;
      value: T | null;
      readBackMessage: string | null;
    }
  | { kind: "rejected"; message: string }
  | { kind: "failed"; message: string; hash: string | null }
  /** Broadcast, but not included in a block within the wait window. */
  | { kind: "unconfirmed"; hash: string; message: string };

export interface UseRealmTxOptions<T> {
  /** Build the message from the connected caller, or throw a validation error. */
  build: (caller: string, reader: MedRelayReader) => AdenaContractMessage;
  /** Optional read-back after confirmation; failures are reported, not fatal. */
  readBack?: (reader: MedRelayReader) => Promise<ReadResult<T>>;
  /** Extra reason submission is blocked, e.g. "Only the regulator can approve". */
  blocker?: string | null;
  readBackAttempts?: number;
  readBackDelayMs?: number;
  onConfirmed?: (state: Extract<RealmTxState<T>, { kind: "confirmed" }>) => void;
}

export interface UseRealmTx<T> {
  state: RealmTxState<T>;
  busy: boolean;
  blocker: string | null;
  submit: () => Promise<RealmTxState<T>>;
  reset: () => void;
  reader: MedRelayReader;
}

function messageOf(error: unknown): string {
  if (error instanceof AdenaError) return error.message;
  return error instanceof Error ? error.message : String(error);
}

const sleep = (ms: number) => new Promise<void>((resolve) => setTimeout(resolve, ms));

export function useRealmTx<T>(options: UseRealmTxOptions<T>): UseRealmTx<T> {
  const config = useMemo(() => getGnoConfig(), []);
  const reader = useMemo(
    () => createMedRelayReader({ rpcUrl: config.rpcUrl, realmPath: config.realmPath }),
    [config.rpcUrl, config.realmPath],
  );
  const wallet = useAdenaWallet();

  const [state, setState] = useState<RealmTxState<T>>({ kind: "idle" });
  const inFlight = useRef(false);

  // The latest callbacks are read at submit time, so a form edit between
  // renders cannot send the values captured by an older render.
  const optionsRef = useRef(options);
  optionsRef.current = options;

  const busy = state.kind === "awaiting_wallet" || state.kind === "submitted";

  const walletBlocker = (() => {
    if (!wallet.available) return "Adena is not installed in this browser.";
    if (wallet.phase === "connecting") return "Waiting for the wallet connection.";
    if (wallet.phase !== "connected" || !wallet.account) return "Connect Adena to sign the transaction.";
    if (wallet.network.kind !== "match") return describeNetworkStatus(wallet.network);
    return null;
  })();

  const blocker = walletBlocker ?? options.blocker ?? null;

  const reset = useCallback(() => setState({ kind: "idle" }), []);

  const submit = useCallback(async (): Promise<RealmTxState<T>> => {
    if (inFlight.current) return state;

    const account = wallet.account;
    if (!account) {
      const failed: RealmTxState<T> = {
        kind: "failed",
        message: "Connect Adena before submitting a transaction.",
        hash: null,
      };
      setState(failed);
      return failed;
    }
    if (wallet.network.kind !== "match") {
      const failed: RealmTxState<T> = {
        kind: "failed",
        message: describeNetworkStatus(wallet.network) ?? "The wallet is on the wrong network.",
        hash: null,
      };
      setState(failed);
      return failed;
    }
    if (optionsRef.current.blocker) {
      const failed: RealmTxState<T> = {
        kind: "failed",
        message: optionsRef.current.blocker,
        hash: null,
      };
      setState(failed);
      return failed;
    }

    inFlight.current = true;
    let message: AdenaContractMessage;
    try {
      message = optionsRef.current.build(account.address, reader);
    } catch (error) {
      const failed: RealmTxState<T> = { kind: "failed", message: messageOf(error), hash: null };
      setState(failed);
      inFlight.current = false;
      return failed;
    }

    setState({ kind: "awaiting_wallet" });

    let submitted: { hash: string; height: string };
    try {
      submitted = await submitRealmCall([message]);
    } catch (error) {
      const message = messageOf(error);
      const next: RealmTxState<T> =
        error instanceof AdenaError && error.kind === "rejected"
          ? { kind: "rejected", message }
          : { kind: "failed", message, hash: null };
      setState(next);
      inFlight.current = false;
      return next;
    }

    setState({ kind: "submitted", hash: submitted.hash });

    let outcome;
    try {
      outcome = await waitForTx(config.rpcUrl, submitted.hash);
    } catch (error) {
      const next: RealmTxState<T> = {
        kind: "unconfirmed",
        hash: submitted.hash,
        message: messageOf(error),
      };
      setState(next);
      inFlight.current = false;
      return next;
    }

    if (outcome.status === "failed") {
      const next: RealmTxState<T> = { kind: "failed", message: outcome.message, hash: submitted.hash };
      setState(next);
      inFlight.current = false;
      return next;
    }
    if (outcome.status === "timeout") {
      const next: RealmTxState<T> = {
        kind: "unconfirmed",
        hash: submitted.hash,
        message: outcome.message,
      };
      setState(next);
      inFlight.current = false;
      return next;
    }

    const readBack = optionsRef.current.readBack;
    let value: T | null = null;
    let readBackMessage: string | null = null;

    if (readBack) {
      const attempts = optionsRef.current.readBackAttempts ?? 8;
      const delay = optionsRef.current.readBackDelayMs ?? 1_500;
      for (let attempt = 0; attempt < attempts; attempt += 1) {
        if (attempt > 0) await sleep(delay);
        const result = await readBack(reader);
        if (result.status === "ok") {
          value = result.value;
          readBackMessage = null;
          break;
        }
        readBackMessage =
          result.status === "not_found"
            ? "the transaction is in a block, but the updated record is not readable yet"
            : result.message;
      }
    }

    const confirmed: RealmTxState<T> = {
      kind: "confirmed",
      hash: submitted.hash,
      height: outcome.tx.height,
      value,
      readBackMessage,
    };
    setState(confirmed);
    optionsRef.current.onConfirmed?.(confirmed);
    inFlight.current = false;
    return confirmed;
  }, [config.rpcUrl, reader, state, wallet.account, wallet.network]);

  return { state, busy, blocker, submit, reset, reader };
}
