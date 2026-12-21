import { z } from "zod";
import { defineComponentMeta } from "@spanrail/meta";

export const citationInspectorMeta = defineComponentMeta({
  name: "citation-inspector",
  component: "CitationInspector",
  title: "Citation inspector",
  purpose:
    "Renders model output with numbered inline citations. Each marker opens a popover with the source and the exact grounded span highlighted inside the source text.",
  whenToUse: [
    "Answers grounded on retrieved documents where reviewers must verify the quoted span.",
    "Auditing why an agent said something.",
  ],
  whenNotToUse: ["Plain footnotes with no source text to inspect.", "Streaming text whose citations are not resolved yet."],
  props: z.object({
    segments: z.array(z.object({ text: z.string(), sourceId: z.string().optional() })),
    sources: z.array(
      z.object({
        id: z.string().min(1),
        title: z.string().min(1),
        url: z.string().optional(),
        text: z.string(),
        spanStart: z.number().int().nonnegative(),
        spanEnd: z.number().int().positive(),
      }),
    ),
    className: z.string().optional(),
  }),
  callbacks: [],
  keywords: ["citation","source","grounded","reference","quote","footnote","retrieval","evidence","provenance"],
  a11y: {
    pattern: "Each marker is a button with an accessible name 'Source n: title' that opens a popover (Base UI) titled with the source.",
    keyboard: [
      { keys: "Tab", action: "Move between citation markers" },
      { keys: "Enter / Space", action: "Open the source popover" },
      { keys: "Escape", action: "Close it and return focus to the marker" },
    ],
    focus: "Focus moves into the popover on open and returns to the marker on close. Markers are 44px on touch devices.",
    contrast: [
      { fg: "accent-brand-text", bg: "bg-subtle", kind: "text" },
      { fg: "ink-secondary", bg: "bg-raised", kind: "text" },
      { fg: "accent-spark", bg: "accent-spark-badge-bg", kind: "text" },
    ],
  },
  examples: {
    valid: [
      {
        title: "One grounded claim",
        code: `<CitationInspector
  segments={[
    { text: "Refunds over $250 need manager approval", sourceId: "policy" },
    { text: "." },
  ]}
  sources={[{
    id: "policy",
    title: "Refund policy v3",
    url: "https://example.com/policy",
    text: "All refunds over $250 need manager approval before processing.",
    spanStart: 4,
    spanEnd: 43,
  }]}
/>`,
      },
    ],
    invalid: [
      { code: `<CitationInspector segments={["text"]} sources={[]} />`, why: "segments are objects with a text field, not strings." },
      { code: `sources={[{ id: "a", title: "A", text: "x", spanStart: 5, spanEnd: 2 }]}`, why: "spanStart must be less than spanEnd and both within text length, otherwise the inspector shows 'Span unavailable'." },
    ],
  },
  tokens: ["bg-subtle", "bg-raised", "border-whisper", "border-hover", "ink-primary", "ink-secondary", "accent-brand-text", "accent-spark", "accent-spark-badge-bg"],
  dependencies: ["@base-ui/react", "clsx", "tailwind-merge"],
  registryDependencies: ["@spanrail/theme-spanrail"],
});
