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
  return (
    <div className={cn("w-full", className)} role="tablist" aria-orientation="horizontal">
      {variant === "underline" ? (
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
                  "relative py-3 px-1 text-sm font-medium transition-colors",
                  "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mr-focus focus-visible:ring-offset-2",
                  activeTab === tab.id
                    ? "text-mr-brand-strong"
                    : "text-mr-text-muted hover:text-mr-text"
                )}
              >
                {tab.label}
                {activeTab === tab.id && (
                  <span
                    className="absolute bottom-[-1px] left-0 right-0 h-0.5 bg-mr-brand-strong"
                    aria-hidden="true"
                  />
                )}
              </button>
            ))}
          </nav>
        </div>
      ) : (
        <div className="flex gap-2 flex-wrap" role="tablist">
          {tabs.map((tab) => (
            <button
              key={tab.id}
              role="tab"
              aria-selected={activeTab === tab.id}
              aria-controls={`panel-${tab.id}`}
              id={`tab-${tab.id}`}
              onClick={() => onChange(tab.id)}
              className={cn(
                "px-3 py-1.5 rounded-md text-sm font-medium transition-colors",
                "focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-mr-focus focus-visible:ring-offset-2",
                activeTab === tab.id
                  ? "bg-mr-brand-soft text-mr-brand-strong"
                  : "text-mr-text-muted hover:text-mr-text hover:bg-mr-surface-subtle"
              )}
            >
              {tab.label}
            </button>
          ))}
        </div>
      )}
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