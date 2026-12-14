import Link from "next/link";
import { cn } from "@/lib/utils/cn";

export function LogoMark({ className }: { className?: string }) {
  return (
    <svg
      viewBox="0 0 32 32"
      className={cn("h-8 w-8", className)}
      role="img"
      aria-label="MedRelay"
    >
      <rect width="32" height="32" rx="9" fill="var(--mr-brand-strong)" />
      <g transform="rotate(-38 16 16)">
        <rect
          x="10.25"
          y="5.25"
          width="11.5"
          height="21.5"
          rx="5.75"
          fill="none"
          stroke="#ffffff"
          strokeWidth="1.9"
        />
        <line x1="10.25" y1="16" x2="21.75" y2="16" stroke="#ffffff" strokeWidth="1.9" />
      </g>
      <circle cx="22.5" cy="9.5" r="2.1" fill="var(--mr-brand)" stroke="var(--mr-brand-strong)" strokeWidth="1" />
    </svg>
  );
}

export function Logo({
  href = "/",
  className,
  markClassName,
  onNavigate,
}: {
  href?: string;
  className?: string;
  markClassName?: string;
  onNavigate?: () => void;
}) {
  return (
    <Link
      href={href}
      onClick={onNavigate}
      className={cn("group inline-flex items-center gap-2.5", className)}
      aria-label="MedRelay home"
    >
      <LogoMark
        className={cn(
          "transition-transform duration-[var(--mr-dur-control)] group-hover:-rotate-6",
          markClassName
        )}
      />
      <span className="font-display text-[19px] font-semibold tracking-[-0.03em] text-mr-text">
        MedRelay
      </span>
    </Link>
  );
}
