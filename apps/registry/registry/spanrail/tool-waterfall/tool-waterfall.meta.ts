import { z } from "zod";
import { defineComponentMeta } from "@spanrail/meta";

const kind = z.enum(["llm", "tool", "retrieval", "guardrail", "hitl", "other"]);
const status = z.enum(["ok", "error", "running", "pending_approval", "blocked", "cached"]);

interface Step {
  id: string;
  name: string;
  kind: z.infer<typeof kind>;
  status: z.infer<typeof status>;
  startMs: number;
  durationMs: number;
  args?: Record<string, unknown>;
  result?: unknown;
  error?: string;
  children?: Step[];
}

const step: z.ZodType<Step, Step> = z.lazy(() =>
  z.object({
    id: z.string().min(1),
    name: z.string().min(1),
    kind,
    status,
    startMs: z.number().nonnegative(),
    durationMs: z.number().nonnegative(),
    args: z.record(z.string(), z.unknown()).optional(),
    result: z.unknown().optional(),
    error: z.string().optional(),
    children: z.array(step).optional(),
  }),
);

export const toolWaterfallMeta = defineComponentMeta({
  name: "tool-waterfall",
  component: "ToolWaterfall",
  title: "Tool waterfall",
  purpose:
    "Timeline of a multi-step agent run. Each row shows the step, its kind, status in words, duration, a proportional bar, and expandable arguments, result and nested child steps.",
  whenToUse: ["Inspecting what an agent did, in order, and where time went.", "Showing which step paused for approval or failed."],
  whenNotToUse: ["Aggregate latency charts across many runs.", "Live token streaming."],
  props: z.object({
    steps: z.array(step),
    totalMs: z.number().positive().optional(),
    defaultExpandedIds: z.array(z.string()).optional(),
    selectedId: z.string().nullable().optional(),
    label: z.string().optional(),
    className: z.string().optional(),
  }),
  callbacks: ["onSelect"],
  optionalCallbacks: ["onSelect"],
  keywords: ["trace","timeline","waterfall","steps","tool call","latency","execution","spans","run history","agent run"],
  a11y: {
    pattern:
      "Labelled region containing nested lists. Rows with details are disclosure buttons (aria-expanded, aria-controls); in select mode (onSelect) rows are toggle buttons (aria-pressed). Bars are images with a text alternative; status is always written out.",
    keyboard: [
      { keys: "Tab", action: "Move between expandable rows" },
      { keys: "Enter / Space", action: "Expand or collapse a row, or select it when onSelect is set" },
    ],
    focus: "JSON blocks are focusable so long payloads can be scrolled by keyboard.",
    contrast: [
      { fg: "ink-secondary", bg: "bg-subtle", kind: "text" },
      { fg: "status-pass", bg: "bg-surface-solid", kind: "text" },
      { fg: "status-fail", bg: "bg-surface-solid", kind: "text" },
      { fg: "accent-spark", bg: "bg-surface-solid", kind: "text" },
      { fg: "accent-brand-text", bg: "bg-surface-solid", kind: "text" },
    ],
  },
  examples: {
    valid: [
      {
        title: "Run with a paused step",
        code: `<ToolWaterfall
  steps={[
    { id: "1", name: "plan", kind: "llm", status: "ok", startMs: 0, durationMs: 820 },
    { id: "2", name: "issue_refund", kind: "tool", status: "pending_approval", startMs: 820, durationMs: 40,
      args: { orderId: "ord_1042", amountCents: 48000 } },
  ]}
/>`,
      },
    ],
    invalid: [
      { code: `{ id: "1", name: "x", kind: "function", status: "success", startMs: 0, durationMs: 5 }`, why: "kind is llm, tool, retrieval, guardrail, hitl or other; status is ok, error, running, pending_approval, blocked or cached." },
      { code: `{ id: "1", name: "x", kind: "tool", status: "ok", startMs: 0, durationMs: -5 }`, why: "durations cannot be negative." },
    ],
  },
  tokens: ["bg-surface-solid", "bg-subtle", "bg-canvas", "border-whisper", "ink-primary", "ink-secondary", "accent-brand", "status-edited", "status-pass", "accent-spark", "status-fail", "status-fail-badge-bg"],
  dependencies: ["clsx", "tailwind-merge"],
  registryDependencies: ["@spanrail/theme-spanrail"],
});
