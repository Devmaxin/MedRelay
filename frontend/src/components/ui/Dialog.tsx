"use client";

import {
  Fragment,
  ReactNode,
  useCallback,
  useEffect,
  useRef,
  useState,
} from "react";
import { X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Button } from "./button";
import { IconButton } from "./button";

interface DialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title?: string;
  description?: string;
  children: ReactNode;
  width?: "default" | "wide";
}

export function Dialog({
  open,
  onOpenChange,
  title,
  description,
  children,
  width = "default",
}: DialogProps) {
  const overlayRef = useRef<HTMLDivElement>(null);
  const contentRef = useRef<HTMLDivElement>(null);
  const previousActiveElement = useRef<HTMLElement | null>(null);

  const handleKeyDown = useCallback(
    (event: KeyboardEvent) => {
      if (event.key === "Escape" && open) {
        onOpenChange(false);
      }
    },
    [open, onOpenChange]
  );

  useEffect(() => {
    if (open) {
      previousActiveElement.current = document.activeElement as HTMLElement;
      document.body.style.overflow = "hidden";
      document.addEventListener("keydown", handleKeyDown);
      // Focus the first focusable element or the close button
      setTimeout(() => {
        const focusable = contentRef.current?.querySelector<HTMLElement>(
          'button, [href], input, select, textarea, [tabindex]:not([tabindex="-1"])'
        );
        focusable?.focus();
      }, 0);
    } else {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
      previousActiveElement.current?.focus();
    }
    return () => {
      document.body.style.overflow = "";
      document.removeEventListener("keydown", handleKeyDown);
    };
  }, [open, handleKeyDown]);

  if (!open) return null;

  return (
    <Fragment>
      <div
        ref={overlayRef}
        className="fixed inset-0 z-50 bg-mr-overlay"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />
      <div
        ref={contentRef}
        className={cn(
          "fixed z-50 w-full max-h-[90vh] overflow-y-auto",
          "left-1/2 -translate-x-1/2 top-10 md:top-[10%]",
          "bg-mr-surface border border-mr-border rounded-xl shadow-[0_12px_32px_rgba(16,24,40,0.18)]",
          "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mr-focus focus-visible:ring-offset-2"
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={title ? "dialog-title" : undefined}
        aria-describedby={description ? "dialog-description" : undefined}
      >
        {(title || description) && (
          <div className="flex items-start justify-between border-b border-mr-border px-5 py-4">
            <div>
              {title && (
                <h2 id="dialog-title" className="text-h3 text-mr-text">
                  {title}
                </h2>
              )}
              {description && (
                <p id="dialog-description" className="text-body text-mr-text-muted mt-1">
                  {description}
                </p>
              )}
            </div>
            <IconButton
              variant="ghost"
              size="sm"
              aria-label="Close dialog"
              onClick={() => onOpenChange(false)}
            >
              <X className="h-5 w-5" aria-hidden="true" />
            </IconButton>
          </div>
        )}
        <div
          className={cn(
            "px-5 py-4",
            "max-w-[calc(100vw-2rem)] md:max-w-[480px]",
            width === "wide" && "md:max-w-[640px]"
          )}
        >
          {children}
        </div>
      </div>
    </Fragment>
  );
}

interface ConfirmDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  confirmText: string;
  cancelText?: string;
  variant?: "primary" | "danger";
  loading?: boolean;
  onConfirm: () => void | Promise<void>;
  onCancel?: () => void;
}

export function ConfirmDialog({
  open,
  onOpenChange,
  title,
  description,
  confirmText,
  cancelText = "Cancel",
  variant = "primary",
  loading,
  onConfirm,
  onCancel,
}: ConfirmDialogProps) {
  const handleConfirm = useCallback(async () => {
    await onConfirm();
    onOpenChange(false);
  }, [onConfirm, onOpenChange]);

  const handleCancel = useCallback(() => {
    onOpenChange(false);
    onCancel?.();
  }, [onOpenChange, onCancel]);

  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <div className="flex flex-col gap-4">
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={handleCancel} disabled={loading}>
            {cancelText}
          </Button>
          <Button
            variant={variant === "danger" ? "danger" : "primary"}
            onClick={handleConfirm}
            disabled={loading}
            loading={loading}
          >
            {confirmText}
          </Button>
        </div>
      </div>
    </Dialog>
  );
}

interface AlertDialogProps {
  open: boolean;
  onOpenChange: (open: boolean) => void;
  title: string;
  description: string;
  onConfirm: () => void | Promise<void>;
}

export function AlertDialog({ open, onOpenChange, title, description, onConfirm }: AlertDialogProps) {
  return (
    <Dialog open={open} onOpenChange={onOpenChange} title={title} description={description}>
      <div className="flex flex-col gap-4">
        <div className="flex justify-end gap-3 pt-2">
          <Button variant="ghost" onClick={() => onOpenChange(false)}>
            Cancel
          </Button>
          <Button variant="danger" onClick={() => { onConfirm(); onOpenChange(false); }}>
            Confirm
          </Button>
        </div>
      </div>
    </Dialog>
  );
}