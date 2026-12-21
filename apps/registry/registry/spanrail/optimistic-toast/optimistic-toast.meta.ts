import { z } from "zod";
import { defineComponentMeta } from "@spanrail/meta";

export const optimisticToastMeta = defineComponentMeta({
  name: "optimistic-toast",
  component: "OptimisticToaster",
  title: "Optimistic toast",
  purpose:
    "Optimistic mutation toolkit: the useOptimisticAction hook applies a change instantly, rolls it back when the server rejects, and raises a toast that names the reason and offers Retry. Includes a failure-injection switch to test the rollback path.",
  whenToUse: [
    "Toggles, status changes and edits where the server almost always succeeds and waiting would feel slow.",
    "You want a visible, testable rollback path.",
  ],
  whenNotToUse: [
    "Irreversible or money-moving actions: confirm with approval-gate and wait for the server.",
    "Creating records whose id only the server can assign.",
  ],
  props: z.object({
    position: z.enum(["top-right", "top-center", "bottom-right", "bottom-center"]).optional(),
    duration: z.number().int().positive().optional(),
  }),
  callbacks: [],
  keywords: ["optimistic","toast","rollback","mutation","undo","retry","notification","failure","save"],
  a11y: {
    pattern: "Sonner renders toasts in an aria-live region; errors name the reason in text and stay longer.",
    keyboard: [
      { keys: "F6", action: "Move focus to the toast region (Sonner default)" },
      { keys: "Tab, Enter", action: "Reach and activate the Retry action" },
    ],
    focus: "Toasts never steal focus. Retry is reachable through the toast region.",
    contrast: [{ fg: "ink-primary", bg: "bg-raised", kind: "text" }],
  },
  examples: {
    valid: [
      {
        title: "Toggle with rollback",
        code: `const { optimistic, run } = useOptimisticAction(trace.archived, (_, next: boolean) => next);

<OptimisticToaster />
<button onClick={() => run(!optimistic, (v) => archiveTrace(trace.id, v), {
  successMessage: "Trace archived",
  failureMessage: "Could not archive trace",
})}>{optimistic ? "Unarchive" : "Archive"}</button>`,
      },
    ],
    invalid: [
      { code: `run(next, commit)`, why: "run requires a third argument with successMessage and failureMessage." },
      { code: `<OptimisticToaster position="middle" />`, why: "position is top-right, top-center, bottom-right or bottom-center." },
    ],
  },
  tokens: ["bg-raised", "border-hover", "ink-primary"],
  dependencies: ["sonner"],
  registryDependencies: ["@spanrail/theme-spanrail"],
});
