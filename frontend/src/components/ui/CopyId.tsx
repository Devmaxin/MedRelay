"use client";

import { useState } from "react";
import { Copy, Check } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "./button";

interface CopyIdProps {
  value: string;
  label?: string;
  className?: string;
  shortened?: boolean;
}

export function CopyId({ value, label, className, shortened = true }: CopyIdProps) {
  const [copied, setCopied] = useState(false);

  const handleCopy = async () => {
    try {
      await navigator.clipboard.writeText(value);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    } catch {
      // Fallback for older browsers
      const textarea = document.createElement("textarea");
      textarea.value = value;
      document.body.appendChild(textarea);
      textarea.select();
      document.execCommand("copy");
      document.body.removeChild(textarea);
      setCopied(true);
      setTimeout(() => setCopied(false), 2000);
    }
  };

  const displayValue = shortened && value.length > 20
    ? `${value.slice(0, 8)}…${value.slice(-8)}`
    : value;

  return (
    <div className="flex items-center gap-2">
      {label && <span className="text-sm text-mr-text-muted">{label}:</span>}
      <span className="font-mono text-sm text-mr-text font-mono truncate max-w-[200px]" title={value}>
        {displayValue}
      </span>
      <Button
        variant="ghost"
        size="sm"
        onClick={handleCopy}
        aria-label={copied ? "Copied" : "Copy to clipboard"}
      >
        {copied ? <svg className="h-4 w-4 text-mr-success" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M5 13l4 4L19 7" /></svg> : <svg className="h-4 w-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth={2} d="M8 5H6a2 2 0 00-2 2v12a2 2 0 002 2h10a2 2 0 002-2v-1M8 5l4 4-4 4m0 0l4 4m0-4h12" /></svg>}
      </Button>
    </div>
  );
}