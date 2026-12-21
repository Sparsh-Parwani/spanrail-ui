"use client";

import dynamic from "next/dynamic";

const loading = () => <p className="text-[13px] text-ink-secondary">Loading demo…</p>;

/** Client-side demo loader for the pinned cue stage. Each demo is its own chunk, fetched when its cue is reached. */
const DEMOS: Record<string, React.ComponentType> = {
  "approval-gate": dynamic(() => import("./approval-gate"), { loading }),
  "triage-bar": dynamic(() => import("./triage-bar"), { loading }),
  "tool-waterfall": dynamic(() => import("./tool-waterfall"), { loading }),
  "streaming-form": dynamic(() => import("./streaming-form"), { loading }),
  "citation-inspector": dynamic(() => import("./citation-inspector"), { loading }),
  "autonomy-slider": dynamic(() => import("./autonomy-slider"), { loading }),
  "secret-field": dynamic(() => import("./secret-field"), { loading }),
  "optimistic-toast": dynamic(() => import("./optimistic-toast"), { loading }),
};

export function ClientDemo({ name }: { name: string }) {
  const Component = Object.hasOwn(DEMOS, name) ? DEMOS[name] : undefined;
  return Component ? <Component /> : null;
}
