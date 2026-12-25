"use client";

import dynamic from "next/dynamic";

/**
 * Loaded from the client on purpose. Chosen in a server component, every demo's code would ship with every component page;
 * this way a page is rendered with its demo and downloads only that one. The imports have to be written out for Next to see them.
 */
const DEMOS: Record<string, React.ComponentType> = {
  "approval-gate": dynamic(() => import("./approval-gate")),
  "triage-bar": dynamic(() => import("./triage-bar")),
  "tool-waterfall": dynamic(() => import("./tool-waterfall")),
  "streaming-form": dynamic(() => import("./streaming-form")),
  "citation-inspector": dynamic(() => import("./citation-inspector")),
  "autonomy-slider": dynamic(() => import("./autonomy-slider")),
  "secret-field": dynamic(() => import("./secret-field")),
  "optimistic-toast": dynamic(() => import("./optimistic-toast")),
};

export function Demo({ name }: { name: string }) {
  const Live = DEMOS[name];
  return Live ? <Live /> : null;
}
