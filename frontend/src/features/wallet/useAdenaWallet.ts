"use client";

import { useContext } from "react";
import { WalletContext, type WalletContextValue } from "./AdenaWalletProvider";

/**
 * The single wallet state every feature reads. Mounted once by the root layout,
 * so the header and any transaction screen see the same connection and the same
 * network verdict.
 */
export function useAdenaWallet(): WalletContextValue {
  const wallet = useContext(WalletContext);
  if (!wallet) throw new Error("useAdenaWallet must be used inside <AdenaWalletProvider>");
  return wallet;
}
