import { z } from "zod";
import { defineComponentMeta } from "@spanrail/meta";

export const secretFieldMeta = defineComponentMeta({
  name: "secret-field",
  component: "SecretField",
  title: "Secret field",
  purpose:
    "Show-once provisioning field for API keys and tokens. Masked by default, reveal and copy on request, auto-hides, and drops the value from the DOM once the user confirms they stored it.",
  whenToUse: ["Displaying a newly created API key, webhook secret or token exactly once."],
  whenNotToUse: [
    "Collecting a password or secret from the user: use a normal password input.",
    "Listing existing keys: render prefix and last4 as plain text instead.",
  ],
  props: z.object({
    label: z.string().min(1),
    secret: z.string().nullable(),
    prefix: z.string().optional(),
    last4: z.string().max(8).optional(),
    revealSeconds: z.number().int().nonnegative().optional(),
    description: z.string().optional(),
    className: z.string().optional(),
  }),
  callbacks: ["onDismiss"],
  optionalCallbacks: ["onDismiss"],
  keywords: ["api key","secret","token","password","credential","copy key","show once","provision"],
  a11y: {
    pattern: "Labelled read-only input with a Reveal toggle (aria-pressed) and a polite status for copy feedback.",
    keyboard: [
      { keys: "Tab", action: "Move between the field, Reveal, Copy and the confirm button" },
      { keys: "Enter / Space", action: "Activate Reveal, Copy or confirm" },
    ],
    focus: "The input is read-only so it is focusable for selection but cannot be edited.",
    contrast: [
      { fg: "ink-secondary", bg: "bg-surface-solid", kind: "text" },
      { fg: "accent-brand-ink", bg: "accent-brand", kind: "text" },
      { fg: "border-control", bg: "bg-canvas", kind: "ui" },
    ],
  },
  examples: {
    valid: [
      {
        title: "After creating a key",
        code: `<SecretField
  label="New API key"
  secret={createdKey}
  prefix="sr_live_"
  last4={createdKey.slice(-4)}
  onDismiss={() => setCreatedKey(null)}
/>`,
      },
    ],
    invalid: [
      { code: `<SecretField label="Key" secret={undefined} />`, why: "secret must be a string or null, never undefined." },
      { code: `<SecretField secret={key} />`, why: "label is required so the input has an accessible name." },
    ],
  },
  tokens: ["border-control", "bg-canvas", "bg-subtle", "border-whisper", "border-hover", "ink-primary", "ink-secondary", "accent-brand", "accent-brand-ink"],
  dependencies: ["clsx", "tailwind-merge"],
  registryDependencies: ["@spanrail/theme-spanrail"],
});
