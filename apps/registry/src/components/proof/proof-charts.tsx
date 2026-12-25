import type { ProofMetrics } from "@/lib/metrics";

/** Entry order of a mark, from 0 to 1. The motion itself is `.proof-band [data-mark]` in globals.css. */
const at = (order: number) => ({ "--at": order.toFixed(3) }) as React.CSSProperties;

const PITCH = 8;

/** One dot per check, placed by how far it clears its own minimum. The amber line is that minimum. */
export function ContrastDots({ columns, top }: ProofMetrics["contrast"]) {
  const width = columns.length * PITCH;
  const height = Math.max(...columns) * PITCH;
  return (
    <>
      <div className="relative border-b border-line-hover pl-2">
        <span className="absolute inset-y-0 left-0 w-0.5 rounded-full bg-spark" />
        <svg viewBox={`0 0 ${width} ${height}`} className="block w-full">
          {columns.flatMap((count, x) =>
            Array.from({ length: count }, (_, y) => (
              <circle key={`${x}-${y}`} data-mark="" cx={x * PITCH + PITCH / 2} cy={height - y * PITCH - PITCH / 2} r={2.9} className="fill-brand" style={at(x / columns.length)} />
            )),
          )}
        </svg>
      </div>
      <div className="mt-1.5 flex justify-between font-mono text-[11px] leading-4 text-ink-secondary">
        <span className="text-spark">Minimum</span>
        <span>{top}×</span>
      </div>
    </>
  );
}

const line = "stroke-ink-muted";
const go = "fill-brand";
const hot = "fill-spark";

/** What each component looks like, reduced to a few strokes on a 64 x 48 tile. A test checks that every component has one. */
export const SKETCHES: Record<string, React.ReactNode> = {
  "approval-gate": (
    <>
      <path d="M12 13h22M12 20h40M12 26h30" className={line} />
      <rect x="12" y="33" width="18" height="7" rx="3.5" className={go} />
      <rect x="34" y="33" width="18" height="7" rx="3.5" className={hot} />
    </>
  ),
  "triage-bar": (
    <>
      <rect x="8" y="16" width="48" height="16" rx="8" className={line} />
      <circle cx="18" cy="24" r="3.5" className={go} />
      <circle cx="28" cy="24" r="3.5" className={hot} />
      <circle cx="38" cy="24" r="3.5" className={line} />
      <path d="M46 21l3 3-3 3" className={line} />
    </>
  ),
  "tool-waterfall": (
    <>
      <rect x="10" y="10" width="18" height="5" rx="2.5" className={go} />
      <rect x="20" y="18" width="14" height="5" rx="2.5" className={go} />
      <rect x="30" y="26" width="20" height="5" rx="2.5" className={hot} />
      <rect x="44" y="34" width="10" height="5" rx="2.5" className={go} />
    </>
  ),
  "streaming-form": (
    <>
      <rect x="10" y="9" width="44" height="12" rx="3" className={line} />
      <path d="M15 15h24" className="stroke-brand" />
      <rect x="10" y="27" width="44" height="12" rx="3" className={line} />
      <path d="M15 33h10" className="stroke-brand" />
      <path d="M29 30v6" className="stroke-spark" />
    </>
  ),
  "citation-inspector": (
    <>
      <path d="M10 13h44M10 21h24M10 37h30" className={line} />
      <rect x="38" y="16" width="10" height="10" rx="3" className={hot} />
      <path d="M10 29h40" className="stroke-brand" />
    </>
  ),
  "autonomy-slider": (
    <>
      <path d="M36 24h19M20 33v3M36 33v3M50 33v3" className={line} />
      <path d="M9 24h27" className="stroke-brand" />
      <circle cx="36" cy="24" r="6" className={hot} />
    </>
  ),
  "secret-field": (
    <>
      <rect x="8" y="15" width="48" height="18" rx="5" className={line} />
      {[16, 23, 30, 37].map((x) => (
        <circle key={x} cx={x} cy="24" r="2.2" className={go} />
      ))}
      <circle cx="47" cy="24" r="3.4" className={hot} />
    </>
  ),
  "optimistic-toast": (
    <>
      <rect x="8" y="14" width="48" height="20" rx="6" className={line} />
      <path d="M16 24a4.5 4.5 0 1 0 1.8-3.6M16.6 17.8l.8 3.4 3.4-.6" className="stroke-spark" />
      <path d="M31 21h17M31 27h11" className={line} />
    </>
  ),
};

export function Sketch({ name, ...svg }: { name: string } & React.SVGProps<SVGSVGElement>) {
  return (
    <svg viewBox="0 0 64 48" fill="none" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" {...svg}>
      {SKETCHES[name]}
    </svg>
  );
}

/** One sketch per component, in the order of the cue sheet. */
export function ComponentSketches({ names }: ProofMetrics["components"]) {
  return (
    <div className="grid grid-cols-4 gap-1.5">
      {names.map((name, i) => (
        <Sketch key={name} name={name} data-mark="" className="h-[3.9rem] w-full rounded-lg bg-subtle" style={at(i / names.length)} />
      ))}
    </div>
  );
}

/** One tile per prop, a row per component. Amber tiles are required. */
export function PropTiles({ rows }: ProofMetrics["props"]) {
  return (
    <div className="space-y-[2px]">
      {rows.map((r) => (
        <div key={r.title} className="flex h-[0.94rem] items-center justify-between gap-2">
          <span className="truncate text-[11px] leading-[0.94rem] text-ink-secondary">{r.title}</span>
          <span className="flex w-[10.6rem] shrink-0 gap-[2px]">
            {Array.from({ length: r.total }, (_, i) => (
              <span key={i} data-mark="" className={`size-2 rounded-[2px] ${i < r.required ? "bg-spark" : "bg-brand"}`} style={at(i / 17)} />
            ))}
          </span>
        </div>
      ))}
    </div>
  );
}

/** One cap per binding. Amber caps belong to the component the caption names. */
export function Keycaps({ keys, most }: ProofMetrics["keys"]) {
  return (
    <div className="flex flex-wrap gap-1">
      {keys.map((k, i) => (
        <kbd
          key={i}
          data-mark=""
          className={`flex h-[1.4rem] items-center rounded-[5px] border border-b-2 bg-subtle px-1.5 text-[11px] leading-none whitespace-nowrap ${k.component === most ? "border-spark text-spark" : "border-line-hover text-ink-primary"}`}
          style={at(i / keys.length)}
        >
          {k.label}
        </kbd>
      ))}
    </div>
  );
}

/** A small gate per theme, painted with that theme's own tokens. */
export function ThemePreviews({ themes }: ProofMetrics["themes"]) {
  return (
    <div className="grid grid-cols-3 gap-2">
      {themes.map((t, i) => (
        <div key={t.id} data-mark="" style={at(i / themes.length)}>
          <div data-theme={t.id} className="rounded-lg border border-control bg-canvas p-2">
            <div className="space-y-2 rounded-[5px] border border-line-hover bg-surface p-2">
              <span className="block h-1.5 w-3/5 rounded-full bg-ink-primary" />
              <span className="block h-1 w-full rounded-full bg-ink-muted" />
              <span className="block h-1 w-4/5 rounded-full bg-ink-muted" />
              <span className="block h-1.5 w-1/2 rounded-full bg-spark" />
              <span className="flex gap-1 pt-1.5">
                <span className="h-2.5 flex-1 rounded-full bg-pass" />
                <span className="h-2.5 flex-1 rounded-full bg-fail" />
              </span>
            </div>
          </div>
          <p className="mt-1.5 text-center text-[11px] leading-4 text-ink-secondary">{t.title}</p>
        </div>
      ))}
    </div>
  );
}

/** The real tool names with the inputs each one takes. */
export function ToolCalls({ tools }: ProofMetrics["tools"]) {
  return (
    <div className="font-mono text-[12px]">
      {tools.map((t, i) => (
        <p key={t.name} data-mark="" className="flex h-[1.375rem] items-center border-t border-line whitespace-nowrap" style={at(i / tools.length)}>
          <span className="text-brand-text">{t.name}</span>
          <span className="text-ink-muted">(</span>
          <span className="text-spark">{t.inputs}</span>
          <span className="text-ink-muted">)</span>
        </p>
      ))}
    </div>
  );
}
