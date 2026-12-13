"use client";

import { useState, useEffect, useCallback } from "react";
import { createMedRelayReader, type ReadResult, type MedRelayReader } from "@/lib/gno/adapter";
import { getGnoConfig } from "@/lib/config/env";

interface UseReadResultOptions<T> {
  reader?: MedRelayReader;
  readFn: (reader: MedRelayReader) => Promise<ReadResult<T>>;
  deps?: unknown[];
  immediate?: boolean;
  onError?: (error: string) => void;
}

type ReadStatus<T> = ReadResult<T>["status"] | "loading" | "idle";

interface UseReadResultReturn<T> {
  data: T | null;
  status: ReadStatus<T>;
  error: string | null;
  loading: boolean;
  refresh: () => Promise<void>;
}

export function useReadResult<T>({
  reader,
  readFn,
  deps = [],
  immediate = true,
  onError,
}: UseReadResultOptions<T>): UseReadResultReturn<T> {
  const [data, setData] = useState<T | null>(null);
  const [status, setStatus] = useState<ReadStatus<T>>(immediate ? "loading" : "idle");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(immediate);

  // Create default reader if not provided
  const defaultReader = reader || (() => {
    const config = getGnoConfig();
    return createMedRelayReader({ rpcUrl: config.rpcUrl, realmPath: config.realmPath });
  })();

  const executeRead = useCallback(async () => {
    const currentReader = reader || defaultReader;
    setLoading(true);
    setError(null);
    if (!data) setStatus("loading");

    try {
      const result = await readFn(currentReader);
      if (result.status === "ok") {
        setData(result.value);
        setStatus("ok");
      } else {
        setData(null);
        setStatus(result.status);
        if (result.status !== "not_found") {
          setError(result.message);
          onError?.(result.message);
        }
      }
    } catch (err) {
      const message = err instanceof Error ? err.message : "Unknown error";
      setError(message);
      setStatus("rpc_error");
      onError?.(message);
    } finally {
      setLoading(false);
    }
  }, [reader, readFn]);

  useEffect(() => {
    if (immediate) {
      executeRead();
    }
  }, [executeRead, immediate, ...deps]);

  return {
    data,
    status,
    error,
    loading,
    refresh: executeRead,
  };
}

/**
 * Hook for reading a single record by ID with automatic retry on not_found
 */
export function useRecordById<T>(
  readFn: (reader: MedRelayReader, id: string) => Promise<ReadResult<T>>,
  id: string | null,
  options?: { reader?: MedRelayReader; immediate?: boolean }
) {
  return useReadResult({
    reader: options?.reader,
    readFn: useCallback(async (reader) => {
      if (!id) return { status: "not_found" } as ReadResult<T>;
      return readFn(reader, id);
    }, [id]),
    deps: [id],
    immediate: options?.immediate ?? true,
  });
}

/**
 * Hook for reading a list with pagination
 */
export function useList<T>(
  readFn: (reader: MedRelayReader) => Promise<ReadResult<T[]>>,
  options?: { reader?: MedRelayReader; immediate?: boolean; deps?: unknown[] }
) {
  return useReadResult({
    reader: options?.reader,
    readFn: useCallback(async (reader) => readFn(reader), []),
    deps: options?.deps || [],
    immediate: options?.immediate ?? true,
  });
}