"use client";

import { Slider } from "@base-ui/react/slider";
import { useId } from "react";
import { cn } from "@/lib/utils";

export type ZoneTone = "pass" | "spark" | "fail" | "brand";

export interface AutonomyZone {
  /** Inclusive upper bound of this zone on the slider scale. Zones must ascend and the last must equal `max`. */
  upTo: number;
  label: string;
  description?: string;
  tone?: ZoneTone;
}

export interface AutonomySliderProps {
  label: string;
  value: number;
  zones?: AutonomyZone[];
  min?: number;
  max?: number;
  step?: number;
  disabled?: boolean;
  /** Unit appended to the number, e.g. "%" or " USD". */
  unit?: string;
  className?: string;
  onValueChange: (value: number) => void;
  onValueCommit?: (value: number) => void;
}

export const DEFAULT_ZONES: AutonomyZone[] = [
  { upTo: 30, label: "Ask first", description: "The agent asks before every consequential action.", tone: "pass" },
  { upTo: 70, label: "Ask when unsure", description: "The agent acts alone only when confidence is high.", tone: "spark" },
  { upTo: 100, label: "Act autonomously", description: "The agent acts and reports afterwards.", tone: "fail" },
];

const TONE_BAR: Record<ZoneTone, string> = {
  pass: "bg-pass",
  spark: "bg-spark",
  fail: "bg-fail",
  brand: "bg-brand",
};
const TONE_TEXT: Record<ZoneTone, string> = {
  pass: "text-pass",
  spark: "text-spark",
  fail: "text-fail",
  brand: "text-brand-text",
};

export function zoneFor(value: number, zones: AutonomyZone[]): AutonomyZone {
  return zones.find((z) => value <= z.upTo) ?? zones[zones.length - 1]!;
}

export function AutonomySlider({
  label,
  value,
  zones = DEFAULT_ZONES,
  min = 0,
  max = 100,
  step = 1,
  disabled = false,
  unit = "%",
  className,
  onValueChange,
  onValueCommit,
}: AutonomySliderProps) {
  const uid = useId();
  const span = max - min;
  const zone = zoneFor(value, zones);
  const tone = zone.tone ?? "brand";

  return (
    <div className={cn("space-y-3 rounded-lg border border-line bg-surface p-4 text-ink-primary", className)}>
      <Slider.Root
        value={value}
        min={min}
        max={max}
        step={step}
        disabled={disabled}
        onValueChange={(v) => onValueChange(Array.isArray(v) ? (v[0] ?? min) : v)}
        onValueCommitted={(v) => onValueCommit?.(Array.isArray(v) ? (v[0] ?? min) : v)}
      >
        <div className="flex items-baseline justify-between gap-3">
          <Slider.Label className="text-[13px] font-medium">{label}</Slider.Label>
          <p className="font-mono text-[13px] tabular-nums">
            {value}
            {unit}
          </p>
        </div>

        <Slider.Control className="flex min-h-11 w-full touch-none items-center">
          <Slider.Track className="relative h-2 w-full rounded-full bg-subtle">
            <Slider.Indicator className={cn("rounded-full", TONE_BAR[tone])} />
            <Slider.Thumb
              getAriaLabel={() => label}
              getAriaValueText={(_f, v) => `${v}${unit}, ${zoneFor(v, zones).label}`}
              className="size-6 rounded-full border-2 border-surface bg-ink-primary has-[:focus-visible]:outline-2 has-[:focus-visible]:outline-offset-2 has-[:focus-visible]:outline-focus data-[disabled]:opacity-50"
            />
          </Slider.Track>
        </Slider.Control>
      </Slider.Root>

      {/* Zone boundaries as text so meaning never depends on color. */}
      <ol aria-label={`${label} zones`} className="relative flex h-5 text-[11px] text-ink-secondary">
        {zones.map((z, i) => {
          const from = i === 0 ? min : zones[i - 1]!.upTo;
          return (
            <li
              key={z.label}
              style={{ width: `${((z.upTo - from) / span) * 100}%` }}
              className={cn("truncate border-l border-line pl-1.5", z === zone && "font-semibold text-ink-primary")}
              aria-current={z === zone ? "true" : undefined}
            >
              {z.label}
              <span className="sr-only">
                , {from} to {z.upTo}
                {unit}
              </span>
            </li>
          );
        })}
      </ol>

      <p id={`${uid}-zone`} role="status" className="text-[13px]">
        <span className={cn("font-semibold", TONE_TEXT[tone])}>{zone.label}.</span>{" "}
        {zone.description ? <span className="text-ink-secondary">{zone.description}</span> : null}
      </p>
    </div>
  );
}
