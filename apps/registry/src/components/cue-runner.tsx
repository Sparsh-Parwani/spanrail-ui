"use client";

import { useRef, type ReactNode } from "react";
import { gsap } from "gsap";
import { ScrollTrigger } from "gsap/ScrollTrigger";
import { useGSAP } from "@gsap/react";

gsap.registerPlugin(ScrollTrigger, useGSAP);

const LABEL = { standby: "Standby", go: "Go" } as const;
const setLamp = (row: Element, state: keyof typeof LABEL) => {
  const lamp = row.querySelector<HTMLElement>("[data-lamp]");
  if (!lamp) return;
  lamp.dataset.state = state;
  const label = lamp.querySelector("[data-lamp-label]");
  if (label) label.textContent = LABEL[state];
};

/**
 * Runs the show on scroll: every [data-cue] row waits on STANDBY and is called GO as it enters.
 * Content is fully visible and lit without JavaScript or under prefers-reduced-motion.
 * Only transform animates (text is never dimmed, so contrast holds while waiting), nothing is pinned, and scrolling is never intercepted.
 */
export function CueRunner({ children, className }: { children: ReactNode; className?: string }) {
  const scope = useRef<HTMLDivElement>(null);

  useGSAP(
    () => {
      const mm = gsap.matchMedia();
      mm.add("(prefers-reduced-motion: no-preference)", () => {
        gsap.utils.toArray<HTMLElement>("[data-cue]").forEach((row) => {
          if (row.getBoundingClientRect().top < window.innerHeight * 0.78) return; // already in view: leave it lit
          gsap.set(row, { y: 14 }); // transform only: dimming text would drop it below WCAG contrast while it waits
          setLamp(row, "standby");
          ScrollTrigger.create({
            trigger: row,
            start: "top 80%",
            once: true,
            onEnter: () => {
              gsap.to(row, { y: 0, duration: 0.5, ease: "power2.out", clearProps: "transform" });
              setLamp(row, "go");
            },
          });
        });
      });
    },
    { scope },
  );

  return (
    <div ref={scope} className={className}>
      {children}
    </div>
  );
}
