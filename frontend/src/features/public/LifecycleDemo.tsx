"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import {
  ArrowRight,
  Building2,
  Check,
  CircleDot,
  Factory,
  Pause,
  Play,
  ScanLine,
  ShieldAlert,
  Truck,
} from "lucide-react";
import { cn } from "@/lib/utils/cn";


import { lifecycleStages as stages, type LifecycleActor as Actor } from "./lifecycle";

const actorIcon: Record<Actor, typeof Factory> = {
  Regulator: ShieldAlert,
  Manufacturer: Factory,
  Distributor: Truck,
  Public: Building2,
};

function actorTone(actor: Actor) {
  switch (actor) {
    case "Regulator":
      return "text-mr-info";
    case "Manufacturer":
      return "text-mr-brand-text";
    case "Distributor":
      return "text-mr-warning";
    default:
      return "text-mr-text-muted";
  }
}

export function LifecycleDemo() {
  const [selected, setSelected] = useState(0);
  const [playing, setPlaying] = useState(false);
  const tabRefs = useRef<(HTMLButtonElement | null)[]>([]);
  const stage = stages[selected];

  const goTo = useCallback((index: number) => {
    setSelected((index + stages.length) % stages.length);
  }, []);

  useEffect(() => {
    if (!playing) return;
    const timer = setInterval(() => {
      setSelected((current) => (current + 1) % stages.length);
    }, 3200);
    return () => clearInterval(timer);
  }, [playing]);

  function togglePlaying() {
    setPlaying((value) => {
      if (value) return false;
      const reduced =
        typeof window !== "undefined" &&
        window.matchMedia("(prefers-reduced-motion: reduce)").matches;
      return !reduced;
    });
  }

  function onKeyDown(event: React.KeyboardEvent<HTMLDivElement>) {
    if (event.key !== "ArrowRight" && event.key !== "ArrowLeft") return;
    event.preventDefault();
    const next =
      event.key === "ArrowRight" ? (selected + 1) % stages.length : (selected - 1 + stages.length) % stages.length;
    goTo(next);
    tabRefs.current[next]?.focus();
  }

  const Icon = actorIcon[stage.actor];

  return (
    <div className="overflow-hidden rounded-2xl border border-mr-border bg-mr-surface">
      <div className="flex flex-col gap-3 border-b border-mr-border px-5 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-3">
          <span className="inline-flex items-center gap-1.5 rounded-full bg-mr-surface-subtle px-2.5 py-1 text-[11px] font-semibold uppercase tracking-[0.08em] text-mr-text-subtle">
            <CircleDot className="h-3 w-3" aria-hidden="true" />
            Simulated
          </span>
          <p className="text-[13px] text-mr-text-muted">
            Illustrative records — not live chain transactions.
          </p>
        </div>
        <div className="flex items-center gap-2">
          <button
            type="button"
            onClick={togglePlaying}
            className="inline-flex h-8 items-center gap-1.5 rounded-md border border-mr-border px-2.5 text-[12px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
          >
            {playing ? <Pause className="h-3.5 w-3.5" /> : <Play className="h-3.5 w-3.5" />}
            {playing ? "Pause" : "Play"}
          </button>
          <span className="font-mono text-[12px] tabular-nums text-mr-text-subtle">
            {String(stage.id).padStart(2, "0")} / {String(stages.length).padStart(2, "0")}
          </span>
        </div>
      </div>

      {/* Stage rail */}
      <div
        role="tablist"
        aria-label="Supply chain lifecycle stages"
        onKeyDown={onKeyDown}
        className="relative flex gap-1 overflow-x-auto border-b border-mr-border px-3 py-3 [scrollbar-width:none] [&::-webkit-scrollbar]:hidden"
      >
        {stages.map((item, index) => {
          const active = index === selected;
          const done = index < selected;
          return (
            <button
              key={item.id}
              ref={(node) => {
                tabRefs.current[index] = node;
              }}
              role="tab"
              aria-selected={active}
              aria-controls="lifecycle-panel"
              tabIndex={active ? 0 : -1}
              onClick={() => {
                setSelected(index);
                setPlaying(false);
              }}
              className={cn(
                "group flex min-w-[124px] flex-1 flex-col gap-1.5 rounded-lg px-3 py-2.5 text-left transition-colors duration-[var(--mr-dur-control)]",
                active ? "bg-mr-surface-subtle" : "hover:bg-mr-surface-subtle/60"
              )}
            >
              <span className="flex items-center gap-2">
                <span
                  className={cn(
                    "flex h-5 w-5 flex-none items-center justify-center rounded-full text-[11px] font-semibold tabular-nums",
                    active
                      ? "bg-mr-text text-mr-text-inverse"
                      : done
                        ? "bg-mr-success-soft text-mr-success"
                        : "bg-mr-surface-subtle text-mr-text-subtle ring-1 ring-mr-border"
                  )}
                >
                  {done ? <Check className="h-3 w-3" /> : item.id}
                </span>
                <span
                  className={cn(
                    "truncate text-[11px] font-semibold uppercase tracking-[0.08em]",
                    active ? "text-mr-text-muted" : "text-mr-text-subtle"
                  )}
                >
                  {item.actor}
                </span>
              </span>
              <span
                className={cn(
                  "truncate text-[12.5px] font-medium",
                  active ? "text-mr-text" : "text-mr-text-muted"
                )}
              >
                {item.title}
              </span>
            </button>
          );
        })}
      </div>

      {/* Custody strip */}
      <div className="border-b border-mr-border bg-mr-canvas/60 px-5 py-4">
        <div className="flex items-center gap-3 sm:gap-6">
          <CustodyNode
            label="Manufacturer"
            units={stage.custody.manufacturer}
            reserved={stage.custody.reserved}
            active={stage.actor === "Manufacturer"}
          />
          <CustodyLink active={stage.id >= 5 && stage.id <= 7} recalled={stage.id >= 8} />
          <CustodyNode
            label="Distributor"
            units={stage.custody.distributor}
            active={stage.actor === "Distributor"}
          />
          <CustodyLink active={stage.id === 6} recalled={stage.id >= 8} />
          <CustodyNode label="Pharmacy" units={0} active={false} muted />
        </div>
      </div>

      {/* Detail */}
      <div id="lifecycle-panel" role="tabpanel" className="grid gap-0 lg:grid-cols-[1.15fr_1fr]">
        <div className="border-b border-mr-border p-5 lg:border-b-0 lg:border-r">
          <div className="flex items-center gap-2">
            <Icon className={cn("h-4 w-4", actorTone(stage.actor))} aria-hidden="true" />
            <span className="text-caption text-mr-text-subtle">{stage.actor}</span>
          </div>
          <h3 className="mt-2 font-display text-[22px] font-semibold tracking-[-0.02em] text-mr-text">
            {stage.title}
          </h3>
          <p className="mt-2 max-w-md text-[14px] leading-relaxed text-mr-text-muted">
            {stage.summary}
          </p>

          <div className="mt-6 rounded-lg border border-mr-border bg-mr-canvas/50 p-4">
            <p className="text-caption text-mr-text-subtle">Recorded on the ledger</p>
            <dl className="mt-3 space-y-2">
              {stage.records.map(([label, value]) => (
                <div key={label} className="flex items-baseline justify-between gap-4">
                  <dt className="text-[12.5px] text-mr-text-muted">{label}</dt>
                  <dd className="truncate font-mono text-[12px] text-mr-text">{value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </div>

        <div className="p-5">
          <dl className="space-y-5">
            <div>
              <dt className="flex items-center gap-1.5 text-caption text-mr-text-subtle">
                <ArrowRight className="h-3 w-3" aria-hidden="true" />
                Function
              </dt>
              <dd className="mt-1 font-mono text-[12.5px] text-mr-text">{stage.action}</dd>
            </div>
            <div>
              <dt className="text-caption text-mr-text-subtle">What changes</dt>
              <dd className="mt-1 text-[13.5px] leading-relaxed text-mr-text-muted">
                {stage.ledger}
              </dd>
            </div>
            <div>
              <dt className="flex items-center gap-1.5 text-caption text-mr-text-subtle">
                <ScanLine className="h-3 w-3" aria-hidden="true" />
                What the public can verify
              </dt>
              <dd className="mt-1 text-[13.5px] leading-relaxed text-mr-text-muted">
                {stage.verifiable}
              </dd>
            </div>
            <div className="rounded-lg bg-mr-brand-soft/60 p-3">
              <dt className="text-caption text-mr-brand-text">Next action</dt>
              <dd className="mt-1 text-[13.5px] font-medium text-mr-brand-ink dark:text-mr-brand-ink">
                {stage.next}
              </dd>
            </div>
          </dl>
        </div>
      </div>

      <div className="flex items-center justify-between border-t border-mr-border px-5 py-3">
        <button
          type="button"
          onClick={() => goTo(selected - 1)}
          className="text-[12.5px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
        >
          ← Previous
        </button>
        <button
          type="button"
          onClick={() => goTo(selected + 1)}
          className="text-[12.5px] font-medium text-mr-text-muted transition-colors hover:text-mr-text"
        >
          Next stage →
        </button>
      </div>
    </div>
  );
}

function CustodyNode({
  label,
  units,
  reserved = 0,
  active,
  muted = false,
}: {
  label: string;
  units: number;
  reserved?: number;
  active: boolean;
  muted?: boolean;
}) {
  return (
    <div
      className={cn(
        "min-w-0 flex-1 rounded-lg border px-3 py-2.5 transition-colors duration-[var(--mr-dur-page)]",
        active
          ? "border-mr-brand-border bg-mr-brand-soft"
          : muted
            ? "border-mr-border bg-mr-surface-subtle"
            : "border-mr-border bg-mr-surface",
      )}
    >
      <p className="truncate text-[11px] font-medium text-mr-text-muted">{label}</p>
      <p className="mt-0.5 font-mono text-[15px] tabular-nums text-mr-text">
        {units}
        <span className="ml-1 text-[11px] font-sans uppercase tracking-wide text-mr-text-muted">
          units
        </span>
      </p>
      <p className="text-[11px] tabular-nums text-mr-text-muted">
        {reserved > 0 ? `${reserved} reserved` : "no reservation"}
      </p>
    </div>
  );
}

function CustodyLink({ active, recalled }: { active: boolean; recalled: boolean }) {
  return (
    <div className="hidden h-px w-6 shrink-0 items-center justify-center sm:flex" aria-hidden="true">
      <svg viewBox="0 0 24 2" className="h-[2px] w-6 overflow-visible">
        <line
          x1="0"
          y1="1"
          x2="24"
          y2="1"
          stroke="currentColor"
          className={cn(
            "transition-colors duration-[var(--mr-dur-page)]",
            recalled ? "text-mr-danger" : active ? "text-mr-brand-text" : "text-mr-border-strong"
          )}
          strokeWidth="1.5"
          strokeDasharray={active ? "3 3" : undefined}
        />
      </svg>
    </div>
  );
}
