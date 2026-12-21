"use client";

import { Popover } from "@base-ui/react/popover";
import { Fragment, useMemo } from "react";
import { cn } from "@/lib/utils";

export interface CitationSource {
  id: string;
  title: string;
  /** Only http(s) links are rendered as links. Anything else is shown as plain text. */
  url?: string;
  /** Full source text the model was grounded on. */
  text: string;
  /** Character offsets [spanStart, spanEnd) of the cited span inside `text`. */
  spanStart: number;
  spanEnd: number;
}

export interface CitationSegment {
  text: string;
  /** When set, a numbered citation marker follows this text. */
  sourceId?: string;
}

export interface CitationInspectorProps {
  segments: CitationSegment[];
  sources: CitationSource[];
  className?: string;
}

function safeHref(url: string | undefined): string | null {
  if (!url) return null;
  try {
    const u = new URL(url);
    return u.protocol === "https:" || u.protocol === "http:" ? u.href : null;
  } catch {
    return null;
  }
}

/** Splits source text around the cited span. Returns null when offsets are not usable. */
export function splitSpan(source: Pick<CitationSource, "text" | "spanStart" | "spanEnd">) {
  const { text, spanStart: s, spanEnd: e } = source;
  if (!Number.isInteger(s) || !Number.isInteger(e) || s < 0 || e > text.length || s >= e) return null;
  return { before: text.slice(0, s), span: text.slice(s, e), after: text.slice(e) };
}

export function CitationInspector({ segments, sources, className }: CitationInspectorProps) {
  const byId = useMemo(() => new Map(sources.map((s) => [s.id, s])), [sources]);
  // Number sources in order of first appearance so [1] is always the first one the reader meets.
  const order = useMemo(() => {
    const seen = new Map<string, number>();
    for (const seg of segments) {
      if (seg.sourceId && byId.has(seg.sourceId) && !seen.has(seg.sourceId)) seen.set(seg.sourceId, seen.size + 1);
    }
    return seen;
  }, [segments, byId]);

  return (
    <p className={cn("text-[15px] leading-relaxed text-ink-primary", className)}>
      {segments.map((seg, i) => {
        const source = seg.sourceId ? byId.get(seg.sourceId) : undefined;
        const n = seg.sourceId ? order.get(seg.sourceId) : undefined;
        return (
          <Fragment key={i}>
            {seg.text}
            {source && n ? <CitationMarker source={source} n={n} /> : null}
          </Fragment>
        );
      })}
    </p>
  );
}

function CitationMarker({ source, n }: { source: CitationSource; n: number }) {
  const parts = splitSpan(source);
  const href = safeHref(source.url);

  return (
    <Popover.Root>
      <Popover.Trigger
        aria-label={`Source ${n}: ${source.title}`}
        className="mx-0.5 inline-flex min-h-6 min-w-6 items-center justify-center rounded border border-line bg-subtle px-1 align-baseline font-mono text-[11px] text-brand-text [@media(hover:hover)]:hover:border-line-hover [@media(pointer:coarse)]:min-h-11 [@media(pointer:coarse)]:min-w-11"
      >
        {n}
      </Popover.Trigger>
      <Popover.Portal>
        <Popover.Positioner sideOffset={8} className="z-50">
          <Popover.Popup className="max-h-[60vh] w-[min(28rem,calc(100vw-2rem))] overflow-y-auto rounded-lg border border-line-hover bg-raised p-4 text-ink-primary outline-none">
            <Popover.Title className="text-[13px] font-semibold">{source.title}</Popover.Title>
            {source.url ? (
              <p className="mt-0.5 break-all font-mono text-[11px] text-ink-secondary">
                {href ? (
                  <a href={href} target="_blank" rel="noopener noreferrer" className="text-brand-text underline">
                    {source.url}
                  </a>
                ) : (
                  source.url
                )}
              </p>
            ) : null}
            <Popover.Description render={<div />} className="mt-3 text-[13px] leading-relaxed text-ink-secondary">
              {parts ? (
                <>
                  <p className="mb-1.5 text-[11px] font-medium text-ink-primary">Cited span (highlighted)</p>
                  <p>
                    {parts.before}
                    <mark className="rounded-sm bg-spark-badge px-0.5 font-medium text-spark underline decoration-2 underline-offset-2">
                      {parts.span}
                    </mark>
                    {parts.after}
                  </p>
                </>
              ) : (
                <>
                  <p className="mb-1.5 text-[11px] font-medium text-spark">Span unavailable: offsets do not match this text.</p>
                  <p>{source.text}</p>
                </>
              )}
            </Popover.Description>
            <Popover.Close className="mt-3 inline-flex min-h-11 items-center rounded-md border border-line bg-subtle px-3 text-[13px] text-ink-primary">
              Close
            </Popover.Close>
          </Popover.Popup>
        </Popover.Positioner>
      </Popover.Portal>
    </Popover.Root>
  );
}
