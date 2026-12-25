"use client";

import { useEffect, useRef } from "react";

const COUNT_MS = 900;
const STAGGER_MS = 70;

/**
 * Plays the proof band once. The HTML arrives settled; when motion is allowed and the band is still below the screen, its marks
 * grow in and its numbers count up as it comes into view.
 */
export function ProofMotion({ children }: { children: React.ReactNode }) {
  const band = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const el = band.current;
    if (!el || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
    // Measured on the section: measuring the band would force the layout that phones skip.
    if ((el.closest("section") ?? el).getBoundingClientRect().top < window.innerHeight) return;

    const digits = [...el.querySelectorAll<HTMLElement>("[data-digits]")];
    const show = (elapsed: number) =>
      digits.forEach((d, i) => {
        const t = Math.min(1, Math.max(0, (elapsed - i * STAGGER_MS) / COUNT_MS));
        d.textContent = String(Math.round(Number(d.dataset.digits) * (1 - (1 - t) ** 4)));
      });
    let frame = 0;
    el.dataset.state = "armed";
    show(0);

    const seen = new IntersectionObserver(
      (entries) => {
        if (!entries.some((e) => e.isIntersecting)) return;
        seen.disconnect();
        el.dataset.state = "run";
        const start = performance.now();
        const total = COUNT_MS + digits.length * STAGGER_MS;
        const tick = (now: number) => {
          show(now - start);
          if (now - start < total) frame = requestAnimationFrame(tick);
        };
        frame = requestAnimationFrame(tick);
      },
      { threshold: 0.2 },
    );
    seen.observe(el);
    return () => {
      seen.disconnect();
      cancelAnimationFrame(frame);
      delete el.dataset.state;
      show(Infinity);
    };
  }, []);

  return (
    <div ref={band} className="proof-band card overflow-hidden">
      {children}
    </div>
  );
}
