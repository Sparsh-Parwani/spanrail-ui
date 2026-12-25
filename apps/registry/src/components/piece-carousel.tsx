"use client";

import Link from "next/link";
import { lazy, Suspense, useCallback, useEffect, useRef, useState } from "react";
import { CodeBlock } from "@/components/code-block";
import { SpanrailMark } from "@/components/spanrail-mark";
import DepthCarousel, { wrap } from "@/components/vendor/react-bits/depth-carousel";
import { useScrollSteps } from "@/lib/use-scroll-steps";
import pictures from "./card-pictures.json";

export interface Piece {
  name: string;
  title: string;
  purpose: string;
  install: string;
}

/** `compact` asks a tall demo for its shorter case, so every card shows its whole component. */
type Demo = React.ComponentType<{ compact?: boolean }>;
const LOAD: Record<string, () => Promise<{ default: Demo }>> = {
  "approval-gate": () => import("@/demos/approval-gate"),
  "triage-bar": () => import("@/demos/triage-bar"),
  "tool-waterfall": () => import("@/demos/tool-waterfall"),
  "streaming-form": () => import("@/demos/streaming-form"),
  "citation-inspector": () => import("@/demos/citation-inspector"),
  "autonomy-slider": () => import("@/demos/autonomy-slider"),
  "secret-field": () => import("@/demos/secret-field"),
  "optimistic-toast": () => import("@/demos/optimistic-toast"),
};
const DEMOS: Record<string, Demo> = Object.fromEntries(Object.entries(LOAD).map(([name, load]) => [name, lazy(load)]));

const STEP: Record<string, number> = { ArrowLeft: -1, ArrowUp: -1, ArrowRight: 1, ArrowDown: 1 };

/** The demo as it looks at rest, at its real size, for cards that are not running it. */
function Picture({ name }: { name: string }) {
  const { lg, sm } = pictures[name as keyof typeof pictures];
  return (
    <picture>
      <source media="(min-width: 640px)" srcSet={`/cards/${name}-lg.avif`} width={lg[0]} height={lg[1]} />
      <img src={`/cards/${name}-sm.avif`} alt="" width={sm[0]} height={sm[1]} loading="lazy" decoding="async" draggable={false} className="block h-auto w-full" />
    </picture>
  );
}

const arrow = "btn-secondary size-11 min-h-11 shrink-0 p-0";

/**
 * The eight components as a deck of flash cards beside their names. The front card runs the real component at full size; the
 * ones behind show a picture of theirs. The names are a tab list: arrow keys, Home and End move the selection.
 *
 * On desktop the deck pins and turns with the scroll. See `useScrollSteps`.
 */
export function PieceCarousel({ pieces }: { pieces: Piece[] }) {
  // Starts on the second piece: the first one is already running in the hero.
  const [turn, setTurn] = useState(1);
  const [settled, setSettled] = useState(1);
  const [near, setNear] = useState(false);
  const stage = useRef<HTMLDivElement>(null);
  const tabs = useRef<(HTMLButtonElement | null)[]>([]);
  const track = useRef<HTMLDivElement>(null);
  const pin = useRef<HTMLDivElement>(null);
  const latest = useRef(turn);

  useEffect(() => {
    const el = stage.current;
    if (!el) return;
    const io = new IntersectionObserver(
      ([entry]) => {
        if (entry?.isIntersecting) {
          setNear(true);
          io.disconnect();
        }
      },
      { rootMargin: "200px 0px" },
    );
    io.observe(el);
    return () => io.disconnect();
  }, []);

  const count = pieces.length;
  const active = wrap(turn, count);
  const show = useCallback(
    (next: number) => {
      // Fetch while the card is still travelling, so the swap from picture to component is immediate.
      void LOAD[pieces[wrap(next, count)]!.name]?.();
      latest.current = next;
      setTurn(next);
    },
    [pieces, count],
  );
  const follow = useCallback(
    (card: number) => {
      const now = wrap(latest.current, count);
      if (card !== now) show(latest.current + card - now);
    },
    [count, show],
  );
  const { goTo, pinned } = useScrollSteps(track, pin, count, follow);
  const turnTo = (next: number) => {
    show(next);
    goTo(wrap(next, count));
  };
  /** Down the list turns cards to the back, up the list brings them out again, one for every name passed. */
  const select = (i: number) => turnTo(turn + i - active);

  const onKeyDown = (e: React.KeyboardEvent) => {
    // Leave Alt+Left and other browser shortcuts alone.
    if (e.altKey || e.ctrlKey || e.metaKey) return;
    const next = e.key === "Home" ? turn - active : e.key === "End" ? turn - active + count - 1 : e.key in STEP ? turn + STEP[e.key]! : null;
    if (next === null) return;
    e.preventDefault();
    turnTo(next);
    tabs.current[wrap(next, count)]?.focus({ preventScroll: !!pinned() });
  };

  /** On narrow screens the card is below the names, so a tap brings it into view. */
  const reveal = () => {
    const el = stage.current;
    if (!el || matchMedia("(min-width: 1024px)").matches || el.getBoundingClientRect().top < window.innerHeight * 0.5) return;
    el.scrollIntoView({ block: "start", behavior: matchMedia("(prefers-reduced-motion: reduce)").matches ? "auto" : "smooth" });
  };

  const piece = pieces[active]!;
  return (
    <div ref={track} className="story-track [--story-run:210vh]">
      <div ref={pin} className="story-pin grid gap-x-7 gap-y-5 lg:grid-cols-[16rem_minmax(0,1fr)] lg:grid-rows-[auto_1fr]">
        <div className="min-w-0">
          <div role="tablist" aria-label="Components" aria-orientation="vertical" onKeyDown={onKeyDown} className="grid grid-cols-2 gap-x-4 border-t border-line bg-canvas/45 [box-shadow:0_0_1.5rem_0.75rem_color-mix(in_srgb,var(--bg-canvas)_45%,transparent)] lg:grid-cols-1">
            {pieces.map((p, i) => (
              <button
                key={p.name}
                ref={(el) => {
                  tabs.current[i] = el;
                }}
                type="button"
                role="tab"
                id={`piece-tab-${p.name}`}
                aria-selected={i === active}
                aria-controls="piece-panel"
                tabIndex={i === active ? 0 : -1}
                onClick={() => {
                  select(i);
                  reveal();
                }}
                className="group relative flex min-h-11 items-center border-b border-line pl-4 text-left text-[14px] font-medium text-ink-secondary hover:text-ink-primary aria-selected:text-ink-primary sm:text-[15px]"
              >
                <span aria-hidden="true" className="absolute inset-y-2.5 left-0 w-[2.5px] origin-center scale-y-0 rounded-full bg-brand transition-transform duration-300 ease-(--ease-enter) group-aria-selected:scale-y-100" />
                {p.title}
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center gap-2">
            <button type="button" aria-label="Previous component" className={arrow} onClick={() => turnTo(turn - 1)}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M15 5l-7 7 7 7" />
              </svg>
            </button>
            <button type="button" aria-label="Next component" className={arrow} onClick={() => turnTo(turn + 1)}>
              <svg viewBox="0 0 24 24" width="18" height="18" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M9 5l7 7-7 7" />
              </svg>
            </button>
            <span className="ml-2 font-mono text-[13px] text-ink-secondary">
              {active + 1} / {count}
            </span>
          </div>
        </div>

        <div ref={stage} id="piece-panel" role="tabpanel" aria-labelledby={`piece-tab-${piece.name}`} className="min-w-0 scroll-mt-20 lg:col-start-2 lg:row-span-2 lg:row-start-1">
          <DepthCarousel
            count={count}
            turn={turn}
            onTurnChange={turnTo}
            onSettle={setSettled}
            className="h-full [perspective-origin:calc(50%-1rem)_15rem] sm:[perspective-origin:calc(50%-3.9rem)_15rem]"
            // Every card is the same size, like a deck: the tallest sets it on desktop, the front one below 1024px.
            cardClassName="relative w-[calc(100%-2rem)] rounded-3xl sm:w-[calc(100%-7.75rem)] max-lg:not-data-front:absolute max-lg:not-data-front:inset-y-0 max-lg:not-data-front:left-0"
            back={
              <div className="grid size-full place-items-center rounded-[inherit] border border-line bg-raised p-4">
                <div className="grid size-full place-items-center rounded-2xl border border-line">
                  <SpanrailMark className="size-20 text-ink-primary" />
                </div>
              </div>
            }
            renderCard={(i) => {
              const p = pieces[i]!;
              const Live = DEMOS[p.name];
              return (
                <div className="flex min-h-[22rem] flex-1 flex-col rounded-[inherit] border border-line bg-surface [box-shadow:var(--shadow-stage)] group-not-data-front/card:overflow-hidden">
                  <div data-carousel-handle className="cursor-grab touch-pan-y border-b border-line px-3 py-4 select-none active:cursor-grabbing sm:px-5">
                    <h3 className="text-xl font-medium tracking-[-0.02em]">{p.title}</h3>
                    <p className="mt-1 text-[14px] text-ink-secondary">{p.purpose}</p>
                  </div>
                  <div data-card-body="" className="flex flex-1 flex-col [justify-content:safe_center] p-3 sm:p-5">
                    <div data-demo={p.name} className="min-w-0">
                      {near && settled === i && Live ? (
                        <div role="group" aria-label={`Live ${p.title} demo`} data-live>
                          <Suspense fallback={<Picture name={p.name} />}>
                            <Live compact />
                          </Suspense>
                        </div>
                      ) : (
                        <Picture name={p.name} />
                      )}
                    </div>
                  </div>
                </div>
              );
            }}
          />
        </div>

        <div className="min-w-0 lg:self-end">
          <CodeBlock wrap label="Install" code={piece.install} />
          <Link href={`/components/${piece.name}`} className="mt-1 inline-flex min-h-11 items-center text-[14px] text-brand-text underline">
            Read the {piece.title} contract
          </Link>
        </div>
      </div>
    </div>
  );
}
