"use client";

// DepthCarousel, React Bits (https://reactbits.dev, github.com/DavidHDev/react-bits).
// Copyright (c) 2026 David Haz. MIT + Commons Clause: site use only, never part of the registry. See THIRD_PARTY.md.
// Changed: cards hold any content and have a back; the front card leaves like a flash card (out to the side, over, and behind
// the pile) and a longer jump turns every card in between; position is controlled from outside; drag starts only on
// [data-carousel-handle]; a small frame loop replaces GSAP. Removed: wheel capture, blur and brightness filters, autoplay,
// built-in buttons and dots, and key handling (the name list beside it does those jobs).

import { useCallback, useEffect, useLayoutEffect, useRef, useState, type CSSProperties, type PointerEvent as ReactPointerEvent, type ReactNode } from "react";

export interface DepthCarouselProps {
  count: number;
  /** How many cards have been turned so far. It keeps counting past `count`, so the direction of a move is never in doubt. */
  turn: number;
  onTurnChange: (turn: number) => void;
  /** Called with the front card once it has stopped moving. */
  onSettle?: (index: number) => void;
  renderCard: (index: number) => ReactNode;
  /** The back of every card, seen while it turns over. */
  back: ReactNode;
  /** Distance between cards: back in px, sideways in percent of a card's width, and the turn of the receding ones in degrees. */
  depth?: number;
  spread?: number;
  tilt?: number;
  visibleCards?: number;
  /** How much darker each step back is, 0 to 1. */
  falloff?: number;
  /** Milliseconds for one card, and for each further card in a longer jump. */
  duration?: number;
  extra?: number;
  className?: string;
  cardClassName?: string;
}

interface Drag {
  id: number;
  x: number;
  from: number;
  lastX: number;
  lastT: number;
  velocity: number;
  moved: boolean;
}

type Look = Required<Pick<DepthCarouselProps, "count" | "depth" | "spread" | "tilt" | "visibleCards" | "falloff">>;

/** How far out the leaving card swings, in percent of its width. Past 50 it is clear of the pile when it is edge-on. */
const SWING = 53;
/** Drag distance, in card widths, that turns one card. */
const DRAG = 0.9;

const clamp = (v: number, min: number, max: number) => Math.min(Math.max(v, min), max);
export const wrap = (v: number, n: number) => ((v % n) + n) % n;

/** Where card `i` is when the deck is at `pos`. */
function place(i: number, pos: number, { count, depth, spread, tilt, visibleCards, falloff }: Look) {
  const ahead = wrap(i - pos, count);
  if (ahead > count - 1) {
    // In flight between the front (0) and the back of the pile (1). It passes behind the pile while edge-on, so the swap never shows.
    const t = count - ahead;
    const out = Math.sin(Math.PI * t);
    const card: CSSProperties = {
      transform: `translate3d(${(-SWING * out).toFixed(2)}%, ${(-2.5 * out).toFixed(2)}%, ${(-depth * visibleCards * t * t - 160 * out).toFixed(1)}px) rotateY(${(-180 * t).toFixed(2)}deg) rotateZ(${(-3 * out).toFixed(2)}deg)`,
      opacity: 1,
      visibility: "visible",
      zIndex: t < 0.5 ? 200 : 1,
    };
    return { card, shade: 0.4 * out };
  }
  const card: CSSProperties = {
    transform: `translate3d(${(spread * ahead).toFixed(2)}%, 0, ${(-depth * ahead).toFixed(1)}px) rotateY(${(tilt * clamp(ahead, 0, 1)).toFixed(2)}deg)`,
    opacity: clamp(visibleCards + 0.5 - ahead, 0, 0.5) * 2,
    visibility: ahead <= visibleCards + 0.5 ? "visible" : "hidden",
    zIndex: Math.round(100 - ahead * 10),
  };
  return { card, shade: clamp(ahead * falloff, 0, 0.86) };
}

export default function DepthCarousel({
  count,
  turn,
  onTurnChange,
  onSettle,
  renderCard,
  back,
  depth = 120,
  spread = 13,
  tilt = 14,
  visibleCards = 3,
  falloff = 0.2,
  duration = 700,
  extra = 230,
  className = "",
  cardClassName = "",
}: DepthCarouselProps) {
  const look: Look = { count, depth, spread, tilt, visibleCards, falloff };
  const index = wrap(turn, count);
  // The first paint is placed by React; after that the frame loop owns these styles.
  const [first] = useState(() => Array.from({ length: count }, (_, i) => place(i, turn, look)));
  const cards = useRef<(HTMLDivElement | null)[]>([]);
  const shades = useRef<(HTMLSpanElement | null)[]>([]);
  const pos = useRef(turn);
  const raf = useRef(0);
  const drag = useRef<Drag | null>(null);
  const justDragged = useRef(false);
  const latest = useRef({ look, duration, extra, onSettle });
  useLayoutEffect(() => {
    latest.current = { look, duration, extra, onSettle };
  });

  const layout = useCallback(() => {
    cards.current.forEach((el, i) => {
      if (!el) return;
      const { card, shade } = place(i, pos.current, latest.current.look);
      el.style.transform = card.transform as string;
      el.style.opacity = String(card.opacity);
      el.style.visibility = card.visibility as string;
      el.style.zIndex = String(card.zIndex);
      const cover = shades.current[i];
      if (cover) cover.style.opacity = shade.toFixed(3);
    });
  }, []);

  const goTo = useCallback(
    (target: number) => {
      cancelAnimationFrame(raf.current);
      const from = pos.current;
      const far = Math.abs(target - from);
      // A card let go of mid-turn already has speed, so it only eases out.
      const midTurn = Math.abs(from - Math.round(from)) > 0.01;
      const { duration, extra } = latest.current;
      const still = far < 0.001 || matchMedia("(prefers-reduced-motion: reduce)").matches;
      const total = still ? 0 : duration * clamp(far, 0.45, 1) + extra * Math.max(0, far - 1);
      const start = performance.now();
      const step = (now: number) => {
        const t = total ? clamp((now - start) / total, 0, 1) : 1;
        const eased = midTurn ? 1 - (1 - t) ** 3 : 0.5 - Math.cos(Math.PI * t) / 2;
        pos.current = t < 1 ? from + (target - from) * eased : target;
        layout();
        if (t < 1) raf.current = requestAnimationFrame(step);
        else latest.current.onSettle?.(wrap(target, latest.current.look.count));
      };
      raf.current = requestAnimationFrame(step);
    },
    [layout],
  );

  useEffect(() => {
    goTo(turn);
    return () => cancelAnimationFrame(raf.current);
  }, [turn, goTo]);

  const cardWidth = () => (cards.current[index]?.offsetWidth ?? 400) * DRAG;
  const onPointerDown = (e: ReactPointerEvent<HTMLDivElement>) => {
    justDragged.current = false;
    if (e.button !== 0 || !(e.target as Element).closest("[data-carousel-handle]")) return;
    drag.current = { id: e.pointerId, x: e.clientX, from: pos.current, lastX: e.clientX, lastT: performance.now(), velocity: 0, moved: false };
  };
  const onPointerMove = (e: ReactPointerEvent<HTMLDivElement>) => {
    const d = drag.current;
    if (!d) return;
    // Let go outside the deck before the drag began: there was no pointerup here to end it.
    if (!d.moved && e.buttons === 0) {
      drag.current = null;
      return;
    }
    const dx = e.clientX - d.x;
    if (!d.moved && Math.abs(dx) > 5) {
      d.moved = true;
      cancelAnimationFrame(raf.current);
      e.currentTarget.setPointerCapture(d.id);
    }
    if (!d.moved) return;
    const now = performance.now();
    d.velocity = (e.clientX - d.lastX) / Math.max(now - d.lastT, 1);
    d.lastX = e.clientX;
    d.lastT = now;
    pos.current = d.from - clamp(dx / cardWidth(), -1, 1);
    layout();
  };
  const onPointerEnd = () => {
    const d = drag.current;
    drag.current = null;
    if (!d?.moved) return;
    justDragged.current = true;
    // A quick flick counts as distance; a pause before letting go cancels it. One drag turns one card at most.
    const flick = performance.now() - d.lastT < 80 ? (-d.velocity * 180) / cardWidth() : 0;
    const way = pos.current + flick - turn;
    const next = Math.abs(way) > 0.25 ? turn + Math.sign(way) : turn;
    if (next === turn) goTo(turn);
    else onTurnChange(next);
  };

  return (
    <div
      className={`relative grid [perspective:1400px] ${className}`}
      onPointerDown={onPointerDown}
      onPointerMove={onPointerMove}
      onPointerUp={onPointerEnd}
      onPointerCancel={onPointerEnd}
    >
      {first.map((at, i) => {
        const front = i === index;
        return (
          <div
            key={i}
            ref={(el) => {
              cards.current[i] = el;
            }}
            style={at.card}
            aria-hidden={front ? undefined : true}
            data-card={i}
            data-front={front || undefined}
            // A mouse shortcut only: keyboards and screen readers use the name list.
            onClick={() => !front && !justDragged.current && onTurnChange(turn + wrap(i - index, count))}
            className={`group/card flex min-w-0 flex-col [grid-area:1/1] [transform-style:preserve-3d] will-change-transform not-data-front:cursor-pointer ${cardClassName}`}
          >
            <div inert={!front} className="relative flex min-h-0 flex-1 flex-col rounded-[inherit] backface-hidden">
              {renderCard(i)}
              <span
                ref={(el) => {
                  shades.current[i] = el;
                }}
                aria-hidden="true"
                style={{ opacity: at.shade }}
                className="pointer-events-none absolute inset-0 rounded-[inherit] bg-canvas"
              />
            </div>
            <div aria-hidden="true" className="pointer-events-none absolute inset-0 rotate-y-180 rounded-[inherit] backface-hidden">
              {back}
            </div>
          </div>
        );
      })}
    </div>
  );
}
