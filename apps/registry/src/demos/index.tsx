const DEMOS: Record<string, () => Promise<{ default: React.ComponentType }>> = {
  "approval-gate": () => import("./approval-gate"),
  "triage-bar": () => import("./triage-bar"),
  "tool-waterfall": () => import("./tool-waterfall"),
  "streaming-form": () => import("./streaming-form"),
  "citation-inspector": () => import("./citation-inspector"),
  "autonomy-slider": () => import("./autonomy-slider"),
  "secret-field": () => import("./secret-field"),
  "optimistic-toast": () => import("./optimistic-toast"),
};

/**
 * Server component that renders one component's live demo. Each demo is its own client module, so a
 * component page ships only the JavaScript for the demo it shows.
 */
export async function Demo({ name }: { name: string }) {
  const load = Object.hasOwn(DEMOS, name) ? DEMOS[name] : undefined;
  if (!load) return <p className="text-[13px] text-ink-secondary">No demo for this component.</p>;
  const { default: Component } = await load();
  return <Component />;
}
