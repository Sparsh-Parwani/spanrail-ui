"use client";

// Adapted from StaggeredMenu, React Bits (https://reactbits.dev, github.com/DavidHDev/react-bits).
// Copyright (c) 2026 David Haz. MIT + Commons Clause: site use only, never part of the registry. See THIRD_PARTY.md.
// Kept: the layered slide-in and the rotating label stagger. Changed: controlled by the site nav, design tokens,
// sentence case, no backdrop blur, no opacity fades, inert and hidden while closed.

import { gsap } from "gsap";
import Link from "next/link";
import { useLayoutEffect, useRef } from "react";

export interface StaggeredItem {
  href: string;
  label: string;
  current?: boolean;
  external?: boolean;
}

export default function StaggeredMenu({ open, items, cta, onNavigate }: { open: boolean; items: StaggeredItem[]; cta: StaggeredItem; onNavigate: () => void }) {
  const root = useRef<HTMLElement>(null);

  useLayoutEffect(() => {
    const el = root.current;
    if (!el) return;
    const sheets = el.querySelectorAll("[data-sheet]");
    const labels = el.querySelectorAll("[data-label]");
    const still = matchMedia("(prefers-reduced-motion: reduce)").matches;
    const tl = gsap.timeline();
    if (open) {
      tl.set(el, { visibility: "visible" })
        .fromTo(sheets, { xPercent: 100 }, { xPercent: 0, duration: 0.55, ease: "power4.out", stagger: 0.07 }, 0)
        .fromTo(labels, { yPercent: 140, rotate: 10 }, { yPercent: 0, rotate: 0, duration: 0.8, ease: "power4.out", stagger: 0.07 }, 0.2);
    } else {
      tl.to(sheets, { xPercent: 100, duration: 0.32, ease: "power3.in" }).set(el, { visibility: "hidden" });
    }
    if (still) tl.progress(1);
    return () => {
      tl.kill();
    };
  }, [open]);

  return (
    <nav ref={root} id="mobile-nav" aria-label="Primary mobile" inert={!open} className="invisible fixed inset-x-0 bottom-0 top-(--nav-h) overflow-hidden md:hidden">
      <div data-sheet aria-hidden="true" className="absolute inset-0 bg-brand" />
      <div data-sheet aria-hidden="true" className="absolute inset-0 bg-spark" />
      <div data-sheet className="absolute inset-0 flex flex-col justify-between overflow-y-auto bg-canvas px-4 pb-[max(1.5rem,env(safe-area-inset-bottom))] pt-6">
        <ul>
          {items.map((item, i) => (
            <li key={item.href} className="overflow-hidden border-b border-line">
              <Link
                href={item.href}
                prefetch={false}
                rel={item.external ? "noopener noreferrer" : undefined}
                aria-current={item.current ? "location" : undefined}
                onClick={onNavigate}
                className="flex min-h-16 items-center justify-between gap-3 text-ink-primary"
              >
                <span data-label className="inline-block origin-bottom text-[2rem] font-medium leading-tight tracking-[-0.028em]">
                  {item.label}
                </span>
                <span aria-hidden="true" className="font-mono text-[13px] text-ink-muted">
                  {String(i + 1).padStart(2, "0")}
                </span>
              </Link>
            </li>
          ))}
        </ul>
        <Link href={cta.href} prefetch={false} onClick={onNavigate} className="btn-primary mt-6 w-full">
          {cta.label}
        </Link>
      </div>
    </nav>
  );
}
