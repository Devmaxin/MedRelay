"use client";

import { ButtonHTMLAttributes, forwardRef } from "react";
import { Loader2 } from "lucide-react";
import { cn } from "@/lib/utils/cn";

type Variant = "primary" | "secondary" | "ghost" | "danger" | "link" | "brand";
type Size = "sm" | "md" | "lg";

const baseStyles =
  "inline-flex items-center justify-center gap-2 rounded-md font-medium whitespace-nowrap " +
  "transition-[background-color,color,border-color,opacity,transform] duration-[var(--mr-dur-micro)] " +
  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mr-focus focus-visible:ring-offset-2 " +
  "focus-visible:ring-offset-mr-canvas disabled:opacity-45 disabled:cursor-not-allowed active:translate-y-px";

const variantStyles: Record<Variant, string> = {
  primary: "bg-mr-text text-mr-text-inverse hover:opacity-90",
  brand: "bg-mr-brand-strong text-white hover:bg-mr-brand-hover",
  secondary:
    "border border-mr-border bg-mr-surface text-mr-text hover:border-mr-border-strong hover:bg-mr-surface-subtle",
  ghost: "text-mr-text-muted hover:bg-mr-surface-subtle hover:text-mr-text",
  danger: "bg-mr-danger text-white hover:opacity-90",
  link: "text-mr-brand-text underline-offset-4 hover:underline",
};

const sizeStyles: Record<Size, string> = {
  sm: "h-8 px-3 text-[12.5px] gap-1.5",
  md: "h-9 px-4 text-[13px]",
  lg: "h-11 px-5 text-[14px]",
};

interface ButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: Size;
  loading?: boolean;
  icon?: React.ReactNode;
}

export const Button = forwardRef<HTMLButtonElement, ButtonProps>(
  ({ className, variant = "primary", size = "md", loading, icon, children, disabled, ...props }, ref) => {
    const isDisabled = disabled || loading;

    return (
      <button
        ref={ref}
        className={cn(baseStyles, variantStyles[variant], sizeStyles[size], className)}
        disabled={isDisabled}
        aria-busy={loading}
        {...props}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : icon}
        {children}
      </button>
    );
  }
);

Button.displayName = "Button";

export interface IconButtonProps extends ButtonHTMLAttributes<HTMLButtonElement> {
  variant?: Variant;
  size?: "sm" | "md";
  loading?: boolean;
  "aria-label": string;
}

export const IconButton = forwardRef<HTMLButtonElement, IconButtonProps>(
  ({ className, variant = "ghost", size = "md", loading, "aria-label": ariaLabel, children, disabled, ...props }, ref) => {
    const isDisabled = disabled || loading;
    const sizeClass = size === "sm" ? "h-8 w-8" : "h-9 w-9";

    return (
      <button
        ref={ref}
        className={cn(
          "inline-flex items-center justify-center rounded-md",
          "transition-[background-color,color,border-color,opacity] duration-[var(--mr-dur-micro)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mr-focus focus-visible:ring-offset-2",
          "disabled:opacity-45 disabled:cursor-not-allowed",
          variantStyles[variant],
          sizeClass,
          className
        )}
        disabled={isDisabled}
        aria-busy={loading}
        aria-label={ariaLabel}
        {...props}
      >
        {loading ? <Loader2 className="h-4 w-4 animate-spin" aria-hidden="true" /> : children}
      </button>
    );
  }
);

IconButton.displayName = "IconButton";
