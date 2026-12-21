"use client";

import Link from "next/link";
import { useState } from "react";
import { REPO_URL } from "@/lib/site";

const LINKS = [
  { href: "/#cue-sheet", label: "Components" },
  { href: "/#agents", label: "For agents" },
  { href: "/#install", label: "Install" },
  { href: "/llms.txt", label: "llms.txt" },
  { href: REPO_URL, label: "GitHub", external: true },
] as const;

const linkCls = "inline-flex min-h-11 items-center rounded-md px-3 text-[14px] text-ink-secondary hover:bg-subtle hover:text-ink-primary";

export function SiteNav() {
  const [open, setOpen] = useState(false);
  return (
    <>
      <nav aria-label="Primary" className="hidden items-center md:flex">
        {LINKS.map((l) => (
          <Link key={l.href} href={l.href} className={linkCls} {...("external" in l ? { rel: "noopener noreferrer" } : {})}>
            {l.label}
          </Link>
        ))}
      </nav>
      <button
        type="button"
        className="inline-flex min-h-11 items-center rounded-md border border-control bg-subtle px-3 text-[14px] text-ink-primary md:hidden"
        aria-expanded={open}
        aria-controls="mobile-nav"
        onClick={() => setOpen((v) => !v)}
      >
        {open ? "Close" : "Menu"}
      </button>
      {open ? (
        <nav id="mobile-nav" aria-label="Primary mobile" className="absolute inset-x-0 top-full border-b border-line bg-surface p-2 md:hidden">
          <ul>
            {LINKS.map((l) => (
              <li key={l.href}>
                <Link href={l.href} className={`${linkCls} w-full`} onClick={() => setOpen(false)} {...("external" in l ? { rel: "noopener noreferrer" } : {})}>
                  {l.label}
                </Link>
              </li>
            ))}
          </ul>
        </nav>
      ) : null}
    </>
  );
}
