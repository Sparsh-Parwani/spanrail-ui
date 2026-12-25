"use client";

import { useState } from "react";
import { CodeBlock } from "@/components/code-block";
import type { InstallPiece } from "@/lib/install";

const THEME = "@spanrail/theme-spanrail";

/** Pick components and copy one command that installs them. Every component brings the theme with it. Picking never resizes the card. */
export function InstallPicker({ pieces, setup, sketches }: { pieces: InstallPiece[]; setup: string; sketches: Record<string, React.ReactNode> }) {
  const [picked, setPicked] = useState<string[]>([pieces[0]!.name]);
  // Kept in catalog order, whatever order they were picked in.
  const chosen = pieces.filter((p) => picked.includes(p.name));
  const all = chosen.length === pieces.length;
  const lines = chosen.reduce((n, p) => n + p.lines, 0);
  const command = (addresses: string[]) => [pieces[0]!.add, ...addresses].join(" ");

  return (
    <div className="card overflow-hidden">
      <div className="p-4 sm:p-6">
        <div className="mb-4 flex min-h-11 items-center justify-between gap-4">
          <p role="status" className="text-[14px] leading-snug text-ink-secondary sm:text-[16px]">
            {chosen.length ? `Adds ${chosen.length} ${chosen.length === 1 ? "file" : "files"}, ${lines.toLocaleString("en-US")} lines, and the theme.` : "Adds the theme only."}
          </p>
          <button type="button" className="btn-secondary w-24 shrink-0 text-[13px]" onClick={() => setPicked(all ? [] : pieces.map((p) => p.name))}>
            {all ? "Clear" : "Pick all"}
          </button>
        </div>
        <div role="group" aria-label="Components to install" className="grid grid-cols-2 gap-2.5 sm:grid-cols-4 sm:gap-3.5">
          {pieces.map((p) => (
            <button
              key={p.name}
              type="button"
              aria-pressed={picked.includes(p.name)}
              onClick={() => setPicked((now) => (now.includes(p.name) ? now.filter((n) => n !== p.name) : [...now, p.name]))}
              className="group relative flex min-w-0 flex-col rounded-2xl border border-line bg-canvas p-2 text-left hover:border-line-hover aria-pressed:border-brand"
            >
              <span aria-hidden="true" className="block overflow-hidden rounded-[0.625rem] bg-subtle py-1 *:h-20 sm:*:h-24 lg:py-3 lg:*:h-28">
                {sketches[p.name]}
              </span>
              <span className="flex flex-1 flex-col justify-between px-1.5 pt-2.5 pb-1.5 lg:flex-row lg:items-baseline lg:gap-2">
                <span className="text-[14px] leading-snug font-medium text-ink-secondary group-hover:text-ink-primary group-aria-pressed:text-ink-primary lg:whitespace-nowrap">{p.title}</span>
                <span className="font-mono text-[12px] whitespace-nowrap text-ink-secondary">{p.lines} lines</span>
              </span>
              <span aria-hidden="true" className="absolute -top-2 -right-2 grid size-6 scale-0 place-items-center rounded-full bg-brand text-brand-ink transition-transform duration-200 ease-(--ease-enter) group-aria-pressed:scale-100 lg:top-4 lg:right-4">
                <svg viewBox="0 0 24 24" width="15" height="15" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
                  <path d="M5 12.5l4.5 4.5L19 7.5" />
                </svg>
              </span>
            </button>
          ))}
        </div>
      </div>
      <div className="grid gap-3.5 border-t border-line p-4 sm:p-6 md:grid-cols-2">
        <CodeBlock wrap label="Terminal" code={command(chosen.length ? chosen.map((p) => p.address) : [THEME])} reserve={command(pieces.map((p) => p.address))} />
        <CodeBlock wrap label="First time only: components.json" code={setup} />
      </div>
    </div>
  );
}
