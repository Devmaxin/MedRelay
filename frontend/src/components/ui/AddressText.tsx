"use client";

import { cn } from "@/lib/utils/cn";

interface AddressTextProps {
  address: string;
  label?: string;
  shortened?: boolean;
  className?: string;
  showFullOnHover?: boolean;
}

export function AddressText({ address, label, shortened = true, className, showFullOnHover = true }: AddressTextProps) {
  const displayValue = shortened && address.length > 20
    ? `${address.slice(0, 8)}…${address.slice(-8)}`
    : address;

  return (
    <span className={cn("font-mono text-sm", className)} title={showFullOnHover ? address : undefined}>
      {displayValue}
    </span>
  );
}

export function WalletAddress({ address, label, className }: { address: string; label?: string; className?: string }) {
  return (
    <div className="flex items-center gap-2">
      {label && <span className="text-sm text-mr-text-muted">{label}:</span>}
      <AddressText address={address} className="font-mono text-sm" />
    </div>
  );
}