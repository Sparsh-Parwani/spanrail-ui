import { z } from "zod";
import { defineComponentMeta } from "@spanrail/meta";

export const autonomySliderMeta = defineComponentMeta({
  name: "autonomy-slider",
  component: "AutonomySlider",
  title: "Autonomy slider",
  purpose:
    "Slider for a confidence threshold or autonomy budget. Named zones are drawn under the track as text, the current zone is announced, and the value is read to screen readers with its zone name.",
  whenToUse: [
    "Letting an admin set how much an agent may do without asking (confidence floor, spend budget).",
    "Any single threshold where the zone name matters as much as the number.",
  ],
  whenNotToUse: ["Range selection with two thumbs.", "Precise numeric entry: pair with a number input instead."],
  props: z.object({
    label: z.string().min(1),
    value: z.number(),
    zones: z
      .array(
        z.object({
          upTo: z.number(),
          label: z.string().min(1),
          description: z.string().optional(),
          tone: z.enum(["pass", "spark", "fail", "brand"]).optional(),
        }),
      )
      .min(1)
      .optional(),
    min: z.number().optional(),
    max: z.number().optional(),
    step: z.number().positive().optional(),
    disabled: z.boolean().optional(),
    unit: z.string().optional(),
    className: z.string().optional(),
  }),
  callbacks: ["onValueChange", "onValueCommit"],
  optionalCallbacks: ["onValueCommit"],
  keywords: ["slider","threshold","confidence","budget","autonomy","limit","permission level","spend limit"],
  a11y: {
    pattern: "WAI-ARIA slider (Base UI) with a visible label, aria-valuetext naming the zone, and a polite status for the zone.",
    keyboard: [
      { keys: "Arrow Left/Right/Up/Down", action: "Change by one step" },
      { keys: "Page Up / Page Down", action: "Change by ten steps" },
      { keys: "Home / End", action: "Jump to min / max" },
    ],
    focus: "The thumb shows a 2px offset focus ring. The control is at least 44px tall for touch.",
    contrast: [
      { fg: "ink-secondary", bg: "bg-surface-solid", kind: "text" },
      { fg: "status-pass", bg: "bg-surface-solid", kind: "text" },
      { fg: "accent-spark", bg: "bg-surface-solid", kind: "text" },
      { fg: "status-fail", bg: "bg-surface-solid", kind: "text" },
      { fg: "border-focus", bg: "bg-surface-solid", kind: "ui" },
    ],
  },
  examples: {
    valid: [
      {
        title: "Autonomy budget",
        code: `<AutonomySlider
  label="Agent autonomy"
  value={autonomy}
  onValueChange={setAutonomy}
  onValueCommit={save}
/>`,
      },
    ],
    invalid: [
      { code: `<AutonomySlider label="Autonomy" value={[40]} ... />`, why: "value is a single number; range sliders are not supported." },
      { code: `<AutonomySlider value={40} onValueChange={f} />`, why: "label is required: the slider needs an accessible name." },
    ],
  },
  tokens: ["bg-surface-solid", "bg-subtle", "border-whisper", "border-focus", "ink-primary", "ink-secondary", "status-pass", "accent-spark", "status-fail", "accent-brand"],
  dependencies: ["@base-ui/react", "clsx", "tailwind-merge"],
  registryDependencies: ["@spanrail/theme-spanrail"],
});
