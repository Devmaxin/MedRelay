"use client";

import { useEffect, useState } from "react";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { Menu, X } from "lucide-react";
import { cn } from "@/lib/utils/cn";
import { Logo } from "./Logo";
import { WalletStatus } from "./WalletStatus";
import { ThemeToggle } from "@/components/theme/ThemeToggle";

const navigation = [
  { href: "/verify", label: "Verify a batch" },
  { href: "/recalls", label: "Recall lookup" },
  { href: "/how-it-works", label: "How it works" },
  { href: "/about", label: "About" },
];

export function PublicHeader() {
  const pathname = usePathname();
  const [mobileOpen, setMobileOpen] = useState(false);

  useEffect(() => {
    if (!mobileOpen) return;
    const original = document.body.style.overflow;
    document.body.style.overflow = "hidden";
    function onKey(event: KeyboardEvent) {
      if (event.key === "Escape") setMobileOpen(false);
    }
    document.addEventListener("keydown", onKey);
    return () => {
      document.body.style.overflow = original;
      document.removeEventListener("keydown", onKey);
    };
  }, [mobileOpen]);

  return (
    <header className="sticky top-0 z-40 border-b border-mr-border bg-mr-canvas/85 backdrop-blur-md">
      <div className="container-public-content flex h-[72px] items-center justify-between gap-6">
        <div className="flex items-center gap-9">
          <Logo />

          <nav className="hidden items-center gap-7 md:flex" aria-label="Main navigation">
            {navigation.map((item) => {
              const active =
                pathname === item.href ||
                (item.href !== "/" && pathname.startsWith(`${item.href}/`));
              return (
                <Link
                  key={item.href}
                  href={item.href}
                  aria-current={active ? "page" : undefined}
                  className={cn(
                    "relative py-1 text-[13.5px] font-medium transition-colors duration-[var(--mr-dur-micro)]",
                    active ? "text-mr-text" : "text-mr-text-muted hover:text-mr-text"
                  )}
                >
                  {item.label}
                  <span
                    className={cn(
                      "absolute -bottom-0.5 left-0 h-px w-full bg-mr-text transition-opacity duration-[var(--mr-dur-control)]",
                      active ? "opacity-100" : "opacity-0"
                    )}
                    aria-hidden="true"
                  />
                </Link>
              );
            })}
          </nav>
        </div>

        <div className="flex items-center gap-2">
          <ThemeToggle />
          <div className="hidden sm:block">
            <WalletStatus />
          </div>
          <button
            type="button"
            className="inline-flex h-9 w-9 items-center justify-center rounded-md text-mr-text-muted hover:bg-mr-surface-subtle hover:text-mr-text md:hidden"
            onClick={() => setMobileOpen(true)}
            aria-label="Open menu"
            aria-expanded={mobileOpen}
          >
            <Menu className="h-5 w-5" aria-hidden="true" />
          </button>
        </div>
      </div>

      {mobileOpen && (
        <div className="fixed inset-0 z-50 md:hidden">
          <div
            className="absolute inset-0 bg-mr-overlay animate-fade-in"
            onClick={() => setMobileOpen(false)}
            aria-hidden="true"
          />
          <div className="absolute inset-x-0 top-0 border-b border-mr-border bg-mr-canvas p-5 shadow-[var(--shadow-popover)] animate-fade-up">
            <div className="flex items-center justify-between">
              <Logo onNavigate={() => setMobileOpen(false)} />
              <button
                type="button"
                onClick={() => setMobileOpen(false)}
                className="inline-flex h-9 w-9 items-center justify-center rounded-md text-mr-text-muted hover:bg-mr-surface-subtle hover:text-mr-text"
                aria-label="Close menu"
              >
                <X className="h-5 w-5" aria-hidden="true" />
              </button>
            </div>

            <nav className="mt-6 flex flex-col" aria-label="Mobile navigation">
              {navigation.map((item) => {
                const active =
                  pathname === item.href ||
                  (item.href !== "/" && pathname.startsWith(`${item.href}/`));
                return (
                  <Link
                    key={item.href}
                    href={item.href}
                    onClick={() => setMobileOpen(false)}
                    className={cn(
                      "border-b border-mr-border py-3.5 text-[15px] font-medium",
                      active ? "text-mr-text" : "text-mr-text-muted"
                    )}
                  >
                    {item.label}
                  </Link>
                );
              })}
            </nav>

            <div className="mt-5 flex items-center justify-between gap-3">
              <WalletStatus />
              <Link
                href="/how-it-works"
                onClick={() => setMobileOpen(false)}
                className="text-[13px] font-medium text-mr-text-muted"
              >
                Lifecycle
              </Link>
            </div>
          </div>
        </div>
      )}
    </header>
  );
}
