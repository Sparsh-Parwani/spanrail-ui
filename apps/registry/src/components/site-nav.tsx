"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { REPO_URL } from "@/lib/site";

const LINKS = [
  { href: "/#cue-sheet", label: "Components", id: "cue-sheet" },
  { href: "/#agents", label: "For agents", id: "agents" },
  { href: "/#install", label: "Install", id: "install" },
  { href: "/llms.txt", label: "llms.txt" },
  { href: REPO_URL, label: "GitHub", external: true },
] as const;

const SECTION_IDS = LINKS.flatMap((l) => ("id" in l ? [l.id] : []));
const linkCls = "inline-flex min-h-11 items-center rounded-full px-4 text-[14px] text-ink-secondary hover:bg-subtle hover:text-ink-primary aria-[current=location]:bg-subtle aria-[current=location]:text-ink-primary";

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const sheet = useRef<HTMLElement>(null);

  // Highlight the section being read. Only the home page has these sections.
  useEffect(() => {
    const els = SECTION_IDS.map((id) => document.getElementById(id)).filter((e): e is HTMLElement => !!e);
    if (!els.length) return;
    const seen = new Set<string>();
    const io = new IntersectionObserver(
      (es) => {
        for (const e of es) {
          if (e.isIntersecting) seen.add(e.target.id);
          else seen.delete(e.target.id);
        }
        setActive(SECTION_IDS.find((id) => seen.has(id)) ?? null);
      },
      { rootMargin: "-30% 0px -60% 0px" },
    );
    els.forEach((e) => io.observe(e));
    return () => io.disconnect();
  }, []);

  // The sheet closes on Escape (focus returns to the button) and on a press outside it.
  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape") {
        setOpen(false);
        button.current?.focus();
      }
    };
    const onDown = (e: PointerEvent) => {
      const t = e.target as Node;
      if (!sheet.current?.contains(t) && !button.current?.contains(t)) setOpen(false);
    };
    document.addEventListener("keydown", onKey);
    document.addEventListener("pointerdown", onDown);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("pointerdown", onDown);
    };
  }, [open]);

  const props = (l: (typeof LINKS)[number]) => ({
    ...("external" in l ? { rel: "noopener noreferrer" } : {}),
    ...("id" in l && active === l.id ? { "aria-current": "location" as const } : {}),
  });

  return (
    <>
      <nav aria-label="Primary" className="hidden items-center gap-1 md:flex">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={linkCls} {...props(l)}>
            {l.label}
          </Link>
        ))}
        <Link href="/#install" className="ml-1 inline-flex min-h-11 items-center rounded-full bg-brand px-5 text-[14px] font-semibold text-brand-ink hover:opacity-90">
          Get started
        </Link>
      </nav>
      <button
        ref={button}
        type="button"
        className="inline-flex min-h-11 items-center rounded-full bg-subtle px-5 text-[14px] font-medium text-ink-primary md:hidden"
        aria-expanded={open}
        aria-controls="mobile-nav"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "Close" : "Menu"}
      </button>
      {open ? (
        <nav ref={sheet} id="mobile-nav" aria-label="Primary mobile" className="absolute inset-x-3 top-full mt-1 rounded-3xl bg-surface p-2 ring-1 ring-line [box-shadow:0_24px_48px_-16px_rgba(0,0,0,0.8)] md:hidden">
          <ul>
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={`${linkCls} w-full text-[16px]`} onClick={() => setOpen(false)} {...props(l)}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
          <Link href="/#install" onClick={() => setOpen(false)} className="mt-2 flex min-h-12 items-center justify-center rounded-full bg-brand text-[15px] font-semibold text-brand-ink">
            Get started
          </Link>
        </nav>
      ) : null}
    </>
  );
}
