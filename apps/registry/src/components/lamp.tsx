export type LampState = "standby" | "go" | "held";
const LABEL: Record<LampState, string> = { standby: "Standby", go: "Go", held: "Held" };

/** A cue light. The label is real text (brackets are decoration), so state never depends on color alone. */
export function Lamp({ state, className }: { state: LampState; className?: string }) {
  return (
    <span data-lamp data-state={state} className={`lamp ${className ?? ""}`.trim()}>
      <span className="lamp-dot" aria-hidden="true" />
      <span className="lamp-text">
        <span aria-hidden="true">[&nbsp;</span>
        <span data-lamp-label>{LABEL[state]}</span>
        <span aria-hidden="true">&nbsp;]</span>
      </span>
    </span>
  );
}
