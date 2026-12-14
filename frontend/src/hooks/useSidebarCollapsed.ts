"use client";

import { useCallback, useSyncExternalStore } from "react";

const KEY = "medrelay-sidebar-collapsed";
const EVENT = "medrelay-sidebar-state";

function subscribe(onChange: () => void) {
  window.addEventListener(EVENT, onChange);
  window.addEventListener("storage", onChange);
  return () => {
    window.removeEventListener(EVENT, onChange);
    window.removeEventListener("storage", onChange);
  };
}

function getSnapshot(): boolean {
  try {
    return localStorage.getItem(KEY) === "true";
  } catch {
    return false;
  }
}

/** Sidebar collapse state persisted to localStorage and shared across tabs. */
export function useSidebarCollapsed(): [boolean, (next: boolean) => void] {
  const collapsed = useSyncExternalStore(subscribe, getSnapshot, () => false);

  const setCollapsed = useCallback((next: boolean) => {
    try {
      localStorage.setItem(KEY, String(next));
    } catch {
      /* storage can be unavailable; the rail still moves for this tab */
    }
    window.dispatchEvent(new Event(EVENT));
  }, []);

  return [collapsed, setCollapsed];
}
