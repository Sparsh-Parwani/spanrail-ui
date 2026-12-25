"use client";

import dynamic from "next/dynamic";
import { useEffect, useRef, useState } from "react";
import { CHAPTERS } from "@/lib/story";

const WebThreads = dynamic(() => import("@/components/vendor/react-bits/web-threads"), { ssr: false });

/** Phones and reduced motion get the still picture instead. */
const WIDE_AND_MOVING = "(min-width: 768px) and (prefers-reduced-motion: no-preference)";
/** The shader takes plain color strings only; these are the obsidian ocean, ice and amber. */
const COLORS = ["#2ea8d1", "#2ea8d1", "#4cc0e6", "#d9f3fc", "#f2994a", "#f2994a"];
/** Once the gate has scrolled away the threads keep crossing here, as a fraction of the screen height. */
const REST = 0.14;
const REST_OPACITY = 0.5;

/** True for devices that should not run the canvas. Two cores alone is not enough: privacy browsers report that on desktops. */
function lowSpec() {
  const nav = navigator as Navigator & { connection?: { saveData?: boolean }; deviceMemory?: number };
  const cores = nav.hardwareConcurrency ?? 4;
  return !!nav.connection?.saveData || cores <= 1 || (cores <= 2 && (nav.deviceMemory ?? 8) <= 2);
}

/**
 * The page background: an ocean and amber gradient with Web Threads over it where the device can afford it.
 * Every thread crosses at one point, held on the hero's gold gate while it is on screen.
 */
export function SiteBackground() {
  const [live, setLive] = useState(false);
  const hub = useRef<{ x: number; y: number } | null>(null);
  const mood = useRef<{ spread: number; speed: number; warm: number }>({ ...CHAPTERS[0].mood });
  const layer = useRef<HTMLDivElement>(null);
  const column = useRef<HTMLDivElement>(null);
  const veil = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const wide = matchMedia(WIDE_AND_MOVING);
    let cancel = () => {};
    // Mounted after idle so the chunk never competes with first paint.
    const sync = () => {
      cancel();
      if (!wide.matches || lowSpec()) return setLive(false);
      if ("requestIdleCallback" in window) {
        const h = window.requestIdleCallback(() => setLive(true), { timeout: 1200 });
        cancel = () => window.cancelIdleCallback(h);
      } else {
        const h = setTimeout(() => setLive(true), 400);
        cancel = () => clearTimeout(h);
      }
    };
    sync();
    wide.addEventListener("change", sync);
    return () => {
      cancel();
      wide.removeEventListener("change", sync);
    };
  }, []);

  useEffect(() => {
    const gate = document.querySelector("[data-gold-gate]");
    if (!live || !gate) return;
    const finale = document.querySelector("[data-finale]");
    let x = 0.5;
    let top = 0;
    let end = { top: Infinity, height: 1 };
    const sections = CHAPTERS.map((c) => document.getElementById(c.id));
    let tops: number[] = [];
    // Layout is read on resize only; scrolling just moves the point.
    const follow = () => {
      const vh = window.innerHeight;
      const rest = Math.max(REST, (top - window.scrollY) / vh);
      // At the end of the page the crossing leaves its resting place and settles behind the footer's wordmark.
      const shown = window.scrollY + vh - end.top;
      const t = Math.min(1, Math.max(0, shown / end.height));
      const last = t * t * (3 - 2 * t);
      const mark = (end.top + end.height / 2 - window.scrollY) / vh;
      // The threads take on the mood of the chapter in the middle of the screen.
      const middle = window.scrollY + vh * 0.5;
      const chapter = tops.reduce((now, y, i) => (y <= middle ? i : now), 0);
      mood.current = CHAPTERS[chapter]!.mood;
      hub.current = { x: x + (0.5 - x) * last, y: last ? rest + (mark - rest) * last : rest };
      // Bright around the gate. Further down the threads quieten, most of all behind the text column.
      const away = Math.min(1, window.scrollY / top);
      if (layer.current) layer.current.style.opacity = String(1 - (1 - REST_OPACITY) * away * (1 - last));
      if (column.current) {
        column.current.style.opacity = String(away);
        // The shade ends where the wordmark begins.
        column.current.style.transform = `translate(-50%, ${-Math.max(0, shown)}px)`;
      }
      // The threads brighten for the wordmark, so the text above it gets a second layer of shade.
      if (veil.current) veil.current.style.opacity = String(last);
    };
    const measure = () => {
      const box = gate.getBoundingClientRect();
      x = (box.left + box.width / 2) / document.documentElement.clientWidth;
      top = box.top + box.height / 2 + window.scrollY;
      const foot = finale?.getBoundingClientRect();
      if (foot) end = { top: foot.top + window.scrollY, height: foot.height };
      tops = sections.map((s) => (s ? s.getBoundingClientRect().top + window.scrollY : Infinity));
      follow();
    };
    const size = new ResizeObserver(measure);
    size.observe(gate);
    size.observe(document.body);
    window.addEventListener("scroll", follow, { passive: true });
    return () => {
      size.disconnect();
      window.removeEventListener("scroll", follow);
    };
  }, [live]);

  return (
    <div aria-hidden="true" className="pointer-events-none fixed inset-0 z-0 overflow-hidden [contain:strict]">
      <div className="absolute inset-0 bg-[radial-gradient(58%_44%_at_78%_18%,color-mix(in_srgb,var(--accent-brand)_14%,transparent)_0%,transparent_72%),radial-gradient(50%_42%_at_18%_76%,color-mix(in_srgb,var(--accent-spark)_9%,transparent)_0%,transparent_70%)]" />
      {live ? (
        <div ref={layer} className="absolute inset-0">
          <WebThreads
            hub={hub}
            mood={mood}
            colors={COLORS}
            coreColor="#d9f3fc"
            threadCount={12}
            speed={0.28}
            frequency={4.2}
            spread={0.34}
            taper={0.09}
            glow={0.0019}
            falloff={0.82}
            thickness={1}
            brightness={0.8}
            depth={0.75}
            pulses={1.4}
            grain={0}
            mouseInteraction
            mouseStrength={0.45}
            lens={1.1}
            beat={3.6}
            pulseOnClick
            dpr={1}
          />
          <div
            ref={column}
            style={{ opacity: 0 }}
            className="absolute top-0 -bottom-16 left-1/2 w-[1280px] bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--bg-canvas)_80%,transparent)_9%_91%,transparent)] [mask:linear-gradient(black_calc(100%-4rem),transparent)] [transform:translate(-50%,0)]"
          >
            <div
              ref={veil}
              style={{ opacity: 0 }}
              className="absolute inset-0 bg-[linear-gradient(90deg,transparent,color-mix(in_srgb,var(--bg-canvas)_55%,transparent)_9%_91%,transparent)]"
            />
          </div>
        </div>
      ) : null}
    </div>
  );
}
