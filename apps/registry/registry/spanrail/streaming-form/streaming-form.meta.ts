import { z } from "zod";
import { defineComponentMeta } from "@spanrail/meta";

export const streamingFormMeta = defineComponentMeta({
  name: "streaming-form",
  component: "StreamingForm",
  title: "Streaming form",
  purpose:
    "Structured form that fills in as an agent streams tool-call JSON. All fields exist from the first frame so values arrive with zero layout shift. Unparseable or crashing input falls back to the raw JSON instead of breaking the page.",
  whenToUse: [
    "Showing a human the arguments an agent is composing, live, so they can review and correct them.",
    "Tool arguments that stream as partial JSON.",
  ],
  whenNotToUse: ["Free-form chat text.", "Forms the user fills in themselves: use a normal form."],
  props: z.object({
    fields: z
      .array(
        z.object({
          name: z.string().min(1),
          label: z.string().min(1),
          type: z.enum(["string", "number", "boolean", "enum"]),
          options: z.array(z.string()).optional(),
          required: z.boolean().optional(),
          description: z.string().optional(),
        }),
      )
      .min(1),
    partialJson: z.string(),
    streaming: z.boolean(),
    submitLabel: z.string().optional(),
    className: z.string().optional(),
  }),
  callbacks: ["onSubmit"],
  keywords: ["stream","streaming","partial json","tool arguments","form","layout shift","skeleton","live fill"],
  a11y: {
    pattern: "Native form controls with labels, aria-busy while streaming, a polite status line, and per-field errors announced with role=alert.",
    keyboard: [
      { keys: "Tab", action: "Move between fields once streaming ends" },
      { keys: "Enter", action: "Submit from a text field" },
    ],
    focus: "While streaming, fields are read-only or disabled and the submit button is disabled; editing starts when the stream ends.",
    contrast: [
      { fg: "ink-secondary", bg: "bg-surface-solid", kind: "text" },
      { fg: "status-fail", bg: "bg-surface-solid", kind: "text" },
      { fg: "status-fail", bg: "status-fail-badge-bg", kind: "text" },
      { fg: "accent-brand-ink", bg: "accent-brand", kind: "text" },
      { fg: "border-control", bg: "bg-canvas", kind: "ui" },
    ],
  },
  examples: {
    valid: [
      {
        title: "Refund arguments as they stream",
        code: `<StreamingForm
  fields={[
    { name: "orderId", label: "Order ID", type: "string", required: true },
    { name: "amountCents", label: "Amount (cents)", type: "number", required: true },
    { name: "reason", label: "Reason", type: "enum", options: ["damaged", "late", "other"] },
  ]}
  partialJson={buffer}
  streaming={status === "streaming"}
  onSubmit={sendToApproval}
/>`,
      },
    ],
    invalid: [
      { code: `<StreamingForm fields={[]} partialJson="" streaming />`, why: "fields needs at least one entry and onSubmit is required." },
      { code: `{ name: "x", label: "X", type: "date" }`, why: "type is string, number, boolean or enum." },
    ],
  },
  tokens: ["border-control", "bg-surface-solid", "bg-canvas", "border-whisper", "border-hover", "ink-primary", "ink-secondary", "accent-brand", "accent-brand-ink", "status-fail", "status-fail-badge-bg"],
  dependencies: ["clsx", "tailwind-merge"],
  registryDependencies: ["@spanrail/theme-spanrail"],
});
