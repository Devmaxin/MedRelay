"use client";

import { useCallback, useEffect, useRef, useState } from "react";

/**
 * One asynchronous read the page depends on.
 *
 * `loading` is distinct from `error` and from an empty result: a failed read is
 * never rendered as "no records". `key` changes trigger a fresh load; `reload`
 * forces one without changing the key.
 */
export type Resource<T> =
  | { kind: "loading" }
  | { kind: "ok"; data: T }
  | { kind: "error"; message: string };

export interface UseResource<T> {
  state: Resource<T>;
  reload: () => void;
  setData: (data: T) => void;
}

export function useResource<T>(load: () => Promise<T>, key: string): UseResource<T> {
  const [state, setState] = useState<Resource<T>>({ kind: "loading" });
  const [version, setVersion] = useState(0);
  const loadRef = useRef(load);
  loadRef.current = load;

  useEffect(() => {
    let cancelled = false;
    setState({ kind: "loading" });
    loadRef
      .current()
      .then((data) => {
        if (!cancelled) setState({ kind: "ok", data });
      })
      .catch((error: unknown) => {
        if (!cancelled) {
          setState({
            kind: "error",
            message: error instanceof Error ? error.message : String(error),
          });
        }
      });
    return () => {
      cancelled = true;
    };
  }, [key, version]);

  const reload = useCallback(() => setVersion((value) => value + 1), []);
  const setData = useCallback((data: T) => setState({ kind: "ok", data }), []);

  return { state, reload, setData };
}

/** Tiny mount timestamp used for an honest "Data as of" line. */
export function loadedAt(): string {
  return new Date().toISOString();
}
