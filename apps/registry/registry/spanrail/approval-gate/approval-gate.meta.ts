import { z } from "zod";
import { defineComponentMeta } from "@spanrail/meta";

export const approvalGateMeta = defineComponentMeta({
  name: "approval-gate",
  component: "ApprovalGate",
  title: "Approval gate",
  purpose:
    "Stops an agent tool call for human review. Shows why it was stopped, spend and confidence against policy, the payload, and an editable before/after diff. Irreversible calls require a typed confirmation.",
  whenToUse: [
    "An agent proposes a tool call that crosses a spend, confidence or irreversibility policy.",
    "A human must approve, edit or reject before the call executes.",
  ],
  whenNotToUse: [
    "Reviewing many items quickly: use triage-bar to move between gates.",
    "A plain confirm dialog for a UI action that no agent proposed.",
  ],
  props: z.object({
    toolName: z.string().min(1),
    agentName: z.string().optional(),
    riskReason: z.string().min(1),
    proposedPayload: z.record(z.string(), z.unknown()),
    editedPayload: z.record(z.string(), z.unknown()).nullable().optional(),
    irreversible: z.boolean().optional(),
    confirmPhrase: z.string().min(1).optional(),
    estimatedImpactCents: z.number().int().nonnegative().optional(),
    spendThresholdCents: z.number().int().nonnegative().optional(),
    confidenceBps: z.number().int().min(0).max(10000).optional(),
    minConfidenceBps: z.number().int().min(0).max(10000).optional(),
    state: z.enum(["pending", "approved", "edited_approved", "rejected", "completed"]).optional(),
    canDecide: z.boolean().optional(),
    isSubmitting: z.boolean().optional(),
    shortcuts: z.boolean().optional(),
    error: z.string().nullable().optional(),
    className: z.string().optional(),
  }),
  callbacks: ["onApprove", "onEditApprove", "onReject"],
  keywords: ["approve","approval","human in the loop","hitl","review","confirm","irreversible","diff","edit payload","reject","policy","gate","sign-off"],
  a11y: {
    pattern: "Labelled region. Decision form fields are native inputs with associated labels; outcome announced via role=status.",
    keyboard: [
      { keys: "Alt+A", action: "Approve (opens typed confirmation first when irreversible)" },
      { keys: "Alt+E", action: "Edit payload" },
      { keys: "Alt+R", action: "Reject with reason" },
      { keys: "Escape", action: "Cancel the open edit, reject or confirm form" },
    ],
    focus: "Shortcuts only fire while focus is inside the gate. Text fields are native, so typing never triggers a decision.",
    contrast: [
      { fg: "ink-primary", bg: "bg-surface-solid", kind: "text" },
      { fg: "accent-spark", bg: "accent-spark-badge-bg", kind: "text" },
      { fg: "status-pass", bg: "status-pass-badge-bg", kind: "text" },
      { fg: "status-fail", bg: "status-fail-badge-bg", kind: "text" },
      { fg: "status-edited", bg: "status-edited-badge-bg", kind: "text" },
      { fg: "accent-brand-ink", bg: "status-pass", kind: "text" },
      { fg: "accent-brand-ink", bg: "status-fail", kind: "text" },
      { fg: "accent-brand-ink", bg: "status-edited", kind: "text" },
      { fg: "border-control", bg: "bg-canvas", kind: "ui" },
      { fg: "border-control", bg: "bg-subtle", kind: "ui" },
    ],
  },
  examples: {
    valid: [
      {
        title: "Refund over the spend cap",
        code: `<ApprovalGate
  toolName="issue_refund"
  agentName="support-agent"
  riskReason="Refund exceeds the $250 policy cap."
  proposedPayload={{ orderId: "ord_1042", amountCents: 48000 }}
  estimatedImpactCents={48000}
  spendThresholdCents={25000}
  confidenceBps={7400}
  minConfidenceBps={8500}
  irreversible
  onApprove={approve}
  onEditApprove={editApprove}
  onReject={reject}
/>`,
      },
    ],
    invalid: [
      {
        code: `<ApprovalGate toolName="x" proposedPayload="{}" />`,
        why: "proposedPayload must be an object, riskReason and the three callbacks are required.",
      },
      {
        code: `<ApprovalGate state="PENDING_APPROVAL" ... />`,
        why: "state is lowercase: pending, approved, edited_approved, rejected or completed.",
      },
    ],
  },
  tokens: ["border-control", 
    "bg-surface-solid", "bg-canvas", "bg-subtle", "border-whisper", "border-hover", "ink-primary", "ink-secondary",
    "ink-muted", "accent-spark", "accent-spark-badge-bg", "status-pass", "status-pass-badge-bg", "status-fail",
    "status-fail-badge-bg", "status-edited", "status-edited-badge-bg", "accent-brand-ink",
  ],
  dependencies: ["clsx", "tailwind-merge"],
  registryDependencies: ["@spanrail/theme-spanrail"],
});
