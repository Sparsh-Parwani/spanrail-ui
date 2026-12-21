import { z } from "zod";
import { defineComponentMeta } from "@spanrail/meta";

export const triageBarMeta = defineComponentMeta({
  name: "triage-bar",
  component: "TriageBar",
  title: "Triage bar",
  purpose:
    "Keyboard-first toolbar for working through a queue of pending agent actions: J/K to move, A/E/R to approve, edit or reject, with batch counts and read-only handling.",
  whenToUse: [
    "A reviewer works through many pending approvals and needs single-key shortcuts.",
    "Decisions apply to the focused item or to a batch selection.",
  ],
  whenNotToUse: [
    "Deciding one item with full context: use approval-gate (the two compose).",
    "Pages with a lot of free-text entry where bare-key shortcuts would surprise users: pass shortcuts={false}.",
  ],
  props: z.object({
    position: z.number().int().nonnegative(),
    total: z.number().int().nonnegative(),
    selectedCount: z.number().int().nonnegative().optional(),
    canDecide: z.boolean().optional(),
    isSubmitting: z.boolean().optional(),
    shortcuts: z.boolean().optional(),
    label: z.string().optional(),
    className: z.string().optional(),
  }),
  callbacks: ["onNext", "onPrev", "onApprove", "onEdit", "onReject"],
  keywords: ["queue","triage","batch","keyboard","shortcuts","j k","bulk","inbox","review many"],
  a11y: {
    pattern: "WAI-ARIA toolbar with a labelled name, roving arrow-key focus and a polite position status.",
    keyboard: [
      { keys: "J / K", action: "Next / previous item" },
      { keys: "A / E / R", action: "Approve / edit / reject the focused item or batch" },
      { keys: "Arrow Left/Right, Home, End", action: "Move between toolbar buttons" },
    ],
    focus:
      "Bare-key shortcuts are skipped while typing in inputs, textareas, selects or contenteditable, inside open dialogs, and whenever Ctrl, Alt or Meta is held.",
    contrast: [
      { fg: "ink-secondary", bg: "bg-subtle", kind: "text" },
      { fg: "accent-brand-ink", bg: "status-pass", kind: "text" },
      { fg: "status-edited", bg: "status-edited-badge-bg", kind: "text" },
      { fg: "status-fail", bg: "status-fail-badge-bg", kind: "text" },
    ],
  },
  examples: {
    valid: [
      {
        title: "Queue toolbar",
        code: `<TriageBar
  position={index}
  total={items.length}
  canDecide={role !== "viewer"}
  onNext={() => setIndex((i) => i + 1)}
  onPrev={() => setIndex((i) => i - 1)}
  onApprove={approveCurrent}
  onEdit={openEditor}
  onReject={rejectCurrent}
/>`,
      },
    ],
    invalid: [
      { code: `<TriageBar position={0} />`, why: "total and all five callbacks are required." },
      { code: `<TriageBar position={-1} total={3} ... />`, why: "position is a zero-based index and cannot be negative." },
    ],
  },
  tokens: ["bg-surface-solid", "bg-subtle", "border-whisper", "ink-primary", "ink-secondary", "status-pass", "status-edited", "status-fail"],
  dependencies: ["clsx", "tailwind-merge"],
  registryDependencies: ["@spanrail/theme-spanrail"],
});
