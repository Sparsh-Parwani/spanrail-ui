"use client";

import dynamic from "next/dynamic";
import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useRef, useState } from "react";
import { SpanrailMark } from "@/components/spanrail-mark";
import { REPO_URL } from "@/lib/site";

/** GSAP and the panel are only fetched the first time a phone opens the menu. */
const StaggeredMenu = dynamic(() => import("@/components/vendor/react-bits/staggered-menu"), { ssr: false });

const LINKS = [
  { href: "/#cue-sheet", label: "Components", id: "cue-sheet" },
  { href: "/#agents", label: "For agents", id: "agents" },
  { href: "/#install", label: "Install", id: "install" },
  { href: "/llms.txt", label: "llms.txt" },
  { href: REPO_URL, label: "GitHub", external: true },
] as const;

const SECTION_IDS = LINKS.flatMap((l) => ("id" in l ? [l.id] : []));
const CTA = { href: "/#install", label: "Get started" };

export function SiteNav() {
  const [open, setOpen] = useState(false);
  const [requested, setRequested] = useState(false);
  const [scrolled, setScrolled] = useState(false);
  const [active, setActive] = useState<string | null>(null);
  const button = useRef<HTMLButtonElement>(null);
  const pathname = usePathname();
  const [page, setPage] = useState(pathname);

  // The nav outlives the page: whatever belonged to the last one is dropped as the next one arrives.
  if (page !== pathname) {
    setPage(pathname);
    setOpen(false);
    setActive(null);
  }

  // Clear at the top of the page, solid with a hairline once content runs under it.
  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);

  // Highlight the section being read. Only the home page has these sections.
  useEffect(() => {
    if (pathname !== "/") return;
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
  }, [pathname]);

  // While the menu is open the page behind it cannot be focused or scrolled. Escape returns focus to the button.
  useEffect(() => {
    if (!open) return;
    const behind = document.querySelectorAll<HTMLElement>("main, footer");
    behind.forEach((el) => (el.inert = true));
    document.documentElement.style.overflow = "hidden";
    const wide = matchMedia("(min-width: 768px)");
    const onWide = () => wide.matches && setOpen(false);
    const onKey = (e: KeyboardEvent) => {
      if (e.key !== "Escape") return;
      setOpen(false);
      button.current?.focus();
    };
    wide.addEventListener("change", onWide);
    document.addEventListener("keydown", onKey);
    return () => {
      behind.forEach((el) => (el.inert = false));
      document.documentElement.style.overflow = "";
      wide.removeEventListener("change", onWide);
      document.removeEventListener("keydown", onKey);
    };
  }, [open]);

  const items = LINKS.map((l) => ({ href: l.href, label: l.label, external: "external" in l, current: "id" in l && active === l.id }));

  return (
    <header
      className={`sticky top-0 z-40 h-(--nav-h) border-b transition-colors duration-200 ${scrolled || open ? "border-line bg-canvas/96" : "border-transparent"}`}
    >
      <div className="shell flex h-full items-center justify-between md:grid md:grid-cols-[1fr_auto_1fr]">
        <Link href="/" prefetch={pathname === "/" ? false : undefined} onClick={() => setOpen(false)} className="inline-flex min-h-11 items-center gap-2.5 justify-self-start whitespace-nowrap text-[15.5px] font-medium tracking-[-0.02em]">
          <SpanrailMark />
          Spanrail UI
        </Link>
        <nav aria-label="Primary" className="hidden items-center md:flex">
          {items.map((l) => (
            <Link
              key={l.href}
              href={l.href}
              prefetch={false}
              rel={l.external ? "noopener noreferrer" : undefined}
              aria-current={l.current ? "location" : undefined}
              className="inline-flex min-h-11 items-center rounded-full px-3 text-[13.5px] font-medium text-ink-secondary transition-colors hover:text-ink-primary aria-[current=location]:text-ink-primary lg:px-4 lg:text-[14px]"
            >
              {l.label}
            </Link>
          ))}
        </nav>
        <Link href={CTA.href} prefetch={false} className="btn-primary hidden justify-self-end text-[13.5px] md:inline-flex">
          {CTA.label}
        </Link>
        <button
          ref={button}
          type="button"
          className="btn-secondary md:hidden"
          aria-expanded={open}
          aria-controls={requested ? "mobile-nav" : undefined}
          onClick={() => {
            setRequested(true);
            setOpen((v) => !v);
          }}
        >
          {open ? "Close" : "Menu"}
        </button>
      </div>
      {requested ? <StaggeredMenu open={open} items={items} cta={CTA} onNavigate={() => setOpen(false)} /> : null}
    </header>
  );
}
