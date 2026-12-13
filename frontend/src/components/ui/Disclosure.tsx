"use client";

import React, { useState } from "react";
import { cn } from "@/lib/utils/cn";

interface DisclosureProps {
  title: string;
  children: React.ReactNode;
  className?: string;
  defaultOpen?: boolean;
}

export function Disclosure({ title, children, className, defaultOpen = false }: DisclosureProps) {
  return (
    <details className={cn("group", className)} open={defaultOpen || undefined}>
      <summary className="flex items-center gap-2 cursor-pointer text-sm font-medium text-mr-text-muted hover:text-mr-text transition-colors">
        <svg className="w-4 h-4 transition-transform group-open:rotate-90" fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
        <span>{title}</span>
      </summary>
      <div className="mt-3 ml-6 pl-4 border-l border-mr-border py-2">
        {children}
      </div>
    </details>
  );
}

export function DisclosurePanel({ title, children, className, open = false }: {
  title: string;
  children: React.ReactNode;
  className?: string;
  open?: boolean;
}) {
  const [openState, setOpenState] = useState(open);

  return (
    <div className="border border-mr-border rounded-lg overflow-hidden">
      <button
        onClick={() => setOpenState(!openState)}
        className="w-full px-4 py-3 flex items-center justify-between bg-mr-surface hover:bg-mr-surface-subtle transition-colors text-left"
        aria-expanded={openState}
      >
        <span className="font-medium text-mr-text">{title}</span>
        <svg className={cn("w-5 h-5 text-mr-text-muted transition-transform", "group-open:rotate-90")} fill="none" stroke="currentColor" viewBox="0 0 24 24">
          <path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M9 5l7 7-7 7" />
        </svg>
      </button>
      {openState && (
        <div className="px-4 pb-4 border-t border-mr-border">
          {children}
        </div>
      )}
    </div>
  );
}

