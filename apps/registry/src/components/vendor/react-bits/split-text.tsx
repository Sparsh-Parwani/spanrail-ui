"use client";

/**
 * SplitText from React Bits (https://reactbits.dev), github.com/DavidHDev/react-bits.
 * Copyright (c) 2026 David Haz. MIT + Commons Clause: website use only, never part of the registry. See THIRD_PARTY.md.
 *
 * Adapted: only the masked rise and the "lift" hover spring are kept. Letters are split in the markup and rise with a CSS
 * transition (`.split-text` in globals.css) instead of GSAP, so this can sit on every page. The HTML arrives settled.
 */
import { useEffect, useRef } from "react";

const STIFFNESS = 180;
const DAMPING = 19;

/** Decorative text: the letters are hidden from assistive tech, so the same words must appear as real text nearby. */
export default function SplitText({ text, className = "", accentLast = false }: { text: string; className?: string; accentLast?: boolean }) {
  const root = useRef<HTMLParagraphElement>(null);

  useEffect(() => {
    const el = root.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;

    let seen: IntersectionObserver | undefined;
    if (el.getBoundingClientRect().top > window.innerHeight) {
      el.dataset.state = "armed";
      seen = new IntersectionObserver(
        (entries) => {
          if (!entries.some((e) => e.isIntersecting)) return;
          seen?.disconnect();
          el.dataset.state = "run";
        },
        { threshold: 0.35 },
      );
      seen.observe(el);
    }

    // Letters near the pointer lift on a spring and drop back. The frame loop stops once they are all at rest.
    const letters = [...el.querySelectorAll<HTMLElement>("[data-letter]")];
    const springs = letters.map(() => ({ y: 0, v: 0 }));
    let centers: number[] = [];
    let pointer: number | null = null;
    let em = 16;
    let frame = 0;
    let last = 0;
    const tick = (now: number) => {
      const dt = Math.min(0.032, Math.max(0.001, (now - last) / 1000));
      last = now;
      let moving = false;
      letters.forEach((node, i) => {
        const s = springs[i]!;
        const d = pointer === null ? 0 : (centers[i]! - pointer) / (em * 0.75);
        const target = pointer === null ? 0 : -em * 0.14 * Math.exp(-(d * d) / 2);
        s.v += (STIFFNESS * (target - s.y) - DAMPING * s.v) * dt;
        s.y += s.v * dt;
        if (Math.abs(target - s.y) < 0.05 && Math.abs(s.v) < 0.5) {
          s.y = target;
          s.v = 0;
        } else moving = true;
        node.style.translate = Math.abs(s.y) > 0.05 ? `0 ${s.y.toFixed(2)}px` : "";
      });
      frame = moving ? requestAnimationFrame(tick) : 0;
    };
    const wake = () => {
      if (frame) return;
      last = performance.now();
      frame = requestAnimationFrame(tick);
    };
    const enter = () => {
      em = parseFloat(getComputedStyle(el).fontSize);
      centers = letters.map((n) => {
        const box = n.getBoundingClientRect();
        return box.left + box.width / 2;
      });
    };
    const move = (e: PointerEvent) => {
      if (e.pointerType !== "mouse") return;
      if (!centers.length) enter();
      pointer = e.clientX;
      wake();
    };
    const leave = () => {
      pointer = null;
      wake();
    };
    el.addEventListener("pointerenter", enter);
    el.addEventListener("pointermove", move);
    el.addEventListener("pointerleave", leave);
    return () => {
      seen?.disconnect();
      cancelAnimationFrame(frame);
      letters.forEach((n) => (n.style.translate = ""));
      delete el.dataset.state;
      el.removeEventListener("pointerenter", enter);
      el.removeEventListener("pointermove", move);
      el.removeEventListener("pointerleave", leave);
    };
  }, []);

  return (
    <p ref={root} aria-hidden="true" className={`split-text ${className}`}>
      {[...text].map((c, i) => (
        <span key={i} data-letter="" style={{ "--i": i } as React.CSSProperties} className={accentLast && i === text.length - 1 ? "text-spark" : undefined}>
          {c}
        </span>
      ))}
    </p>
  );
}
