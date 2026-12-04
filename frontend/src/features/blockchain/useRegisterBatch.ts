"use client";

import { useCallback, useMemo, useRef, useState } from "react";
import { getGnoConfig } from "@/lib/config/env";
import { createMedRelayReader } from "@/lib/gno/adapter";
import { useAdenaWallet } from "@/features/wallet/useAdenaWallet";
import { describeNetworkStatus } from "@/features/wallet/network";
import { submitRealmCall } from "@/features/wallet/adena";
import { buildRegisterBatchMessage } from "./batchRegistration";
import { runRegistration, type RegistrationState } from "./registrationFlow";
import { waitForTx } from "./tx";

export interface BatchFormValues {
  batchId: string;
  productId: string;
  lotNumber: string;
  /** `YYYY-MM-DD` straight from the date input; never round-tripped through `Date`. */
  manufactureDate: string;
  expiryDate: string;
  /** Raw text, `"500"`; parsed only after the emptiness check. */
  quantity: string;
}

export const emptyBatchForm: BatchFormValues = {
  batchId: "",
  productId: "",
  lotNumber: "",
  manufactureDate: "",
  expiryDate: "",
  quantity: "",
};

export interface UseRegisterBatch {
  state: RegistrationState;
  busy: boolean;
  /** Why submission is blocked right now, or null when it is not. */
  blocker: string | null;
  submit: (values: BatchFormValues) => Promise<void>;
  reset: () => void;
}

export function useRegisterBatch(): UseRegisterBatch {
  const config = useMemo(() => getGnoConfig(), []);
  const reader = useMemo(
    () => createMedRelayReader({ rpcUrl: config.rpcUrl, realmPath: config.realmPath }),
    [config.rpcUrl, config.realmPath],
  );
  const wallet = useAdenaWallet();

  const [state, setState] = useState<RegistrationState>({ kind: "idle" });
  const inFlight = useRef(false);

  const busy = state.kind === "awaiting_wallet" || state.kind === "submitted";

  const blocker = (() => {
    if (!wallet.available) return "Adena is not installed in this browser.";
    if (wallet.phase === "connecting") return "Waiting for the wallet connection.";
    if (wallet.phase !== "connected" || !wallet.account) return "Connect Adena to sign the transaction.";
    if (wallet.network.kind !== "match") return describeNetworkStatus(wallet.network);
    return null;
  })();

  const submit = useCallback(
    async (values: BatchFormValues) => {
      if (inFlight.current) return;
      const account = wallet.account;
      if (!account) {
        setState({ kind: "failed", message: "Connect Adena before registering a batch.", hash: null });
        return;
      }
      if (wallet.network.kind !== "match") {
        setState({
          kind: "failed",
          message: describeNetworkStatus(wallet.network) ?? "The wallet is on the wrong network.",
          hash: null,
        });
        return;
      }

      inFlight.current = true;
      try {
        await runRegistration(values.batchId.trim(), {
          buildMessage: () =>
            buildRegisterBatchMessage({
              caller: account.address,
              realmPath: config.realmPath,
              batchId: values.batchId.trim(),
              productId: values.productId.trim(),
              lotNumber: values.lotNumber.trim(),
              manufactureDate: values.manufactureDate,
              expiryDate: values.expiryDate,
              quantity: Number(values.quantity),
            }),
          submit: (messages) => submitRealmCall(messages),
          waitForTx: (hash) => waitForTx(config.rpcUrl, hash),
          readBack: (batchId) => reader.getBatchVerification(batchId),
          onState: setState,
        });
      } finally {
        inFlight.current = false;
      }
    },
    [config.realmPath, config.rpcUrl, reader, wallet.account, wallet.network],
  );

  const reset = useCallback(() => setState({ kind: "idle" }), []);

  return { state, busy, blocker, submit, reset };
}
