import type { ProofMetrics } from "@/lib/metrics";
import { ComponentSketches, ContrastDots, Keycaps, PropTiles, ThemePreviews, ToolCalls } from "./proof-charts";
import { ProofMotion } from "./proof-motion";

/** Hairline band of build-time numbers. Each picture draws one mark per thing counted. */
export function ProofBand({ metrics: m }: { metrics: ProofMetrics }) {
  return (
    <ProofMotion>
      {/* Each cell draws its top and left hairline; the negative margin tucks the outer ones under the panel edge. */}
      <ul className="-mt-px -ml-px grid sm:grid-cols-2 lg:grid-cols-3">
        <Cell {...m.contrast}>
          <ContrastDots {...m.contrast} />
        </Cell>
        <Cell {...m.components}>
          <ComponentSketches {...m.components} />
        </Cell>
        <Cell {...m.props}>
          <PropTiles {...m.props} />
        </Cell>
        <Cell {...m.keys}>
          <Keycaps {...m.keys} />
        </Cell>
        <Cell {...m.themes}>
          <ThemePreviews {...m.themes} />
        </Cell>
        <Cell {...m.tools}>
          <ToolCalls {...m.tools} />
        </Cell>
      </ul>
    </ProofMotion>
  );
}

function Cell({ label, value, caption, children }: { label: string; value: number; caption: string; children: React.ReactNode }) {
  return (
    <li data-metric={label} className="grid min-w-0 grid-cols-[1fr_auto] border-t border-l border-line px-4 py-5 sm:flex sm:flex-col sm:p-6 lg:px-7">
      <p className="text-[14px] font-medium text-ink-secondary">{label}</p>
      <p className="row-span-2 font-mono text-[2.5rem] leading-none font-medium tracking-[-0.035em] tabular-nums sm:mt-2 lg:text-[3rem]">
        <span className="sr-only">{value}</span>
        <span aria-hidden="true" data-digits={value}>
          {value}
        </span>
      </p>
      <p className="col-start-1 text-[14px] leading-snug text-ink-secondary sm:mt-2.5">{caption}</p>
      <div aria-hidden="true" className="col-span-2 mt-5 flex min-w-0 flex-col justify-end sm:min-h-[8.25rem] sm:flex-1">
        {children}
      </div>
    </li>
  );
}
