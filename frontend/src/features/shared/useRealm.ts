"use client";

import { useMemo } from "react";
import { getGnoConfig } from "@/lib/config/env";
import { createMedRelayReader, type MedRelayReader } from "@/lib/gno/adapter";

/** The single client-side realm reader every workflow screen uses. */
export function useRealm(): {
  config: ReturnType<typeof getGnoConfig>;
  reader: MedRelayReader;
} {
  const config = useMemo(() => getGnoConfig(), []);
  const reader = useMemo(
    () => createMedRelayReader({ rpcUrl: config.rpcUrl, realmPath: config.realmPath }),
    [config.rpcUrl, config.realmPath],
  );
  return { config, reader };
}
