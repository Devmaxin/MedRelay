"use client";

import { cn } from "@/lib/utils/cn";

interface TabsProps {
  tabs: { id: string; label: string }[];
  activeTab: string;
  onChange: (tabId: string) => void;
  className?: string;
  variant?: "underline" | "pills";
}

export function Tabs({ tabs, activeTab, onChange, className, variant = "underline" }: TabsProps) {
  if (variant === "pills") {
    return (
      <div
        className={cn(
          "inline-flex max-w-full gap-0.5 overflow-x-auto rounded-lg bg-mr-surface-subtle p-0.5 ring-1 ring-mr-border [scrollbar-width:none] [&::-webkit-scrollbar]:hidden",
          className
        )}
        role="tablist"
        aria-orientation="horizontal"
      >
        {tabs.map((tab) => (
          <button
            key={tab.id}
            role="tab"
            aria-selected={activeTab === tab.id}
            aria-controls={`panel-${tab.id}`}
            id={`tab-${tab.id}`}
            onClick={() => onChange(tab.id)}
            className={cn(
              "whitespace-nowrap rounded-md px-3 py-1.5 text-[12.5px] font-medium transition-colors duration-[var(--mr-dur-micro)]",
              "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mr-focus focus-visible:ring-offset-2",
              activeTab === tab.id
                ? "bg-mr-surface text-mr-text shadow-[0_1px_2px_rgba(14,26,36,0.08)]"
                : "text-mr-text-muted hover:text-mr-text"
            )}
          >
            {tab.label}
          </button>
        ))}
      </div>
    );
  }

  return (
    <div className={cn("w-full", className)} role="tablist" aria-orientation="horizontal">
      <div className="border-b border-mr-border">
        <nav className="flex gap-6 overflow-x-auto" aria-label="Tabs">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              id={`tab-${tab.id}`}
              onClick={() => onChange(tab.id)}
              className={cn(
                "relative py-3 text-[13px] font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mr-focus focus-visible:ring-offset-2",
                activeTab === tab.id
                  ? "text-mr-text"
                  : "text-mr-text-muted hover:text-mr-text"
              )}
            >
              {tab.label}
              {activeTab === tab.id && (
                <span
                  className="absolute -bottom-px left-0 right-0 h-[2px] bg-mr-text"
                  aria-hidden="true"
                />
              )}
            </button>
          ))}
        </nav>
      </div>
    </div>
  );
}

interface TabPanelProps {
  id: string;
  activeTab: string;
  children: React.ReactNode;
  className?: string;
}

export function TabPanel({ id, activeTab, children, className }: TabPanelProps) {
  if (activeTab !== id) return null;

  return (
    <div
      id={`panel-${id}`}
      role="tabpanel"
      aria-labelledby={`tab-${id}`}
      className={cn("mt-4", className)}
    >
      {children}
    </div>
  );
}
