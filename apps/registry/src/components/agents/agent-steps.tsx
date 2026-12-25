"use client";

import { useCallback, useEffect, useRef, useState } from "react";
import { useScrollSteps } from "@/lib/use-scroll-steps";

export interface Step {
  id: string;
  title: string;
  tool: string;
  result: string;
  tone: "brand" | "fail" | "pass";
  panel: React.ReactNode;
}

const MOVE: Record<string, number> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };
const TONE = { brand: "text-brand-text", fail: "text-fail", pass: "text-pass" };

/**
 * The steps of an agent's run as a tab list beside a stage. Every panel is in the HTML. On desktop they share one grid cell, so
 * the stage keeps its height. When motion is allowed, the rows of a panel slide in as the section arrives and on each change.
 *
 * On desktop the run pins and plays from the first step to the last with the scroll. See `useScrollSteps`. Elsewhere it opens on
 * `start`.
 */
export function AgentSteps({ steps, start, children }: { steps: Step[]; start: number; children?: React.ReactNode }) {
  const [active, setActive] = useState(start);
  const latest = useRef(start);
  const track = useRef<HTMLDivElement>(null);
  const root = useRef<HTMLDivElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);

  useEffect(() => {
    const el = root.current;
    const card = stage.current;
    if (!el || !card || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Measured on the section: measuring the card would force the layout that phones skip.
    if ((el.closest("section") ?? el).getBoundingClientRect().top < window.innerHeight) {
      el.dataset.state = "ready";
      return;
    }
    el.dataset.state = "armed";
    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        seen.disconnect();
        el.dataset.state = "run";
      },
      { threshold: 0.25 },
    );
    seen.observe(card);
    return () => {
      seen.disconnect();
      delete el.dataset.state;
    };
  }, []);

  const follow = useCallback((i: number) => {
    if (i === latest.current) return;
    latest.current = i;
    // While armed, the rows keep waiting for the section to arrive.
    if (root.current?.dataset.state === "ready") root.current.dataset.state = "run";
    setActive(i);
  }, []);
  const { goTo, pinned } = useScrollSteps(track, root, steps.length, follow);

  const select = (i: number) => {
    if (root.current?.dataset.state) root.current.dataset.state = "run";
    latest.current = i;
    setActive(i);
    goTo(i);
  };

  const onKeyDown = (e: React.KeyboardEvent) => {
    // Leave Alt+Left and other browser shortcuts alone.
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const last = steps.length - 1;
    const next = e.key === "Home" ? 0 : e.key === "End" ? last : e.key in MOVE ? (active + MOVE[e.key]! + steps.length) % steps.length : null;
    if (next === null) return;
    e.preventDefault();
    select(next);
    tabs.current[next]?.focus({ preventScroll: !!pinned() });
  };

  return (
    <div ref={track} className="story-track [--story-run:140vh]">
      <div ref={root} className="agent-run story-pin grid gap-x-8 gap-y-4 lg:grid-cols-[minmax(0,5fr)_minmax(0,8fr)] lg:grid-rows-[1fr_auto]">
        <div role="tablist" aria-label="An agent's run" aria-orientation="vertical" onKeyDown={onKeyDown} className="relative grid min-w-0 grid-cols-2 gap-2.5 lg:grid-cols-1 lg:auto-rows-fr lg:gap-0 lg:border-y lg:border-line lg:bg-canvas/45 lg:[box-shadow:0_0_1.5rem_0.75rem_color-mix(in_srgb,var(--bg-canvas)_45%,transparent)]">
          {/* The line through the four nodes. It fills down to the selected one. */}
          <span aria-hidden="true" className="absolute inset-y-[12.5%] left-[0.8125rem] hidden w-0.5 bg-raised lg:block">
            <span className="block size-full origin-top bg-brand transition-transform duration-500 ease-(--ease-enter)" style={{ transform: `scaleY(${active / (steps.length - 1)})` }} />
          </span>
          {steps.map((s, i) => (
            <button
              key={s.id}
              ref={(el) => {
                tabs.current[i] = el;
              }}
              type="button"
              role="tab"
              id={`agent-tab-${s.id}`}
              aria-selected={i === active}
              aria-controls={`agent-panel-${s.id}`}
              tabIndex={i === active ? 0 : -1}
              onClick={() => select(i)}
              className="group relative flex min-w-0 flex-col items-start justify-between gap-2 rounded-2xl border border-line bg-surface p-3 text-left aria-selected:border-brand lg:aria-selected:border-line lg:flex-row lg:items-center lg:justify-start lg:gap-4 lg:rounded-none lg:border-0 lg:border-b lg:bg-transparent lg:p-0 lg:py-4 lg:last:border-b-0"
            >
              <span
                aria-hidden="true"
                className={`grid size-7 shrink-0 place-items-center rounded-full border-2 font-mono text-[12px] ${i === active ? "border-brand bg-brand text-brand-ink" : i < active ? "border-brand bg-surface text-brand-text" : "border-control bg-surface text-ink-secondary"}`}
              >
                {i + 1}
              </span>
              <span className="min-w-0 lg:flex-1">
                <span className="block text-[14px] leading-snug font-medium text-ink-secondary group-hover:text-ink-primary group-aria-selected:text-ink-primary sm:text-[16px]">{s.title}</span>
                <span className="mt-0.5 block truncate font-mono text-[12px] text-ink-secondary max-sm:hidden">{s.tool}</span>
              </span>
              <span className={`font-mono text-[12px] whitespace-nowrap max-lg:absolute max-lg:top-[1.125rem] max-lg:right-3 ${TONE[s.tone]}`}>{s.result}</span>
            </button>
          ))}
        </div>

        <div ref={stage} className="grid min-w-0 overflow-hidden rounded-2xl border border-line bg-surface [box-shadow:var(--shadow-stage)] sm:rounded-3xl lg:col-start-2 lg:row-span-2 lg:row-start-1">
          {steps.map((s, i) => (
            <div
              key={s.id}
              role="tabpanel"
              id={`agent-panel-${s.id}`}
              aria-labelledby={`agent-tab-${s.id}`}
              data-active={i === active ? "" : undefined}
              className="flex min-w-0 flex-col [grid-area:1/1] not-data-active:max-lg:hidden not-data-active:lg:invisible"
            >
              {s.panel}
            </div>
          ))}
        </div>

        <div className="min-w-0">{children}</div>
      </div>
    </div>
  );
}
