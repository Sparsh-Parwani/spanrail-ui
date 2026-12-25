import { catalog } from "@spanrail/catalog";
import { TOOL_INPUTS } from "@spanrail/mcp/src";
import { evaluatePairs, THEMES } from "@spanrail/tokens/contrast";

/** Columns in the contrast dot plot. */
const COLUMNS = 30;

const sum = (list: number[]) => list.reduce((a, b) => a + b, 0);
const sentence = (s: string) => (s.charAt(0).toUpperCase() + s.slice(1)).replace("-", " ");

/** "Arrow Left/Right, Home, End" becomes "←/→/Home/End", short enough for a keycap. */
export function keycap(keys: string): string {
  const short: Record<string, string> = { Left: "←", Right: "→", Up: "↑", Down: "↓", Escape: "Esc" };
  return keys
    .replace(/Page Up/g, "PgUp")
    .replace(/Page Down/g, "PgDn")
    .replace(/Arrow /g, "")
    .split(/[\s,/]+/)
    .map((k) => short[k] ?? k)
    .join("/");
}

/**
 * The proof section's data, read from the tokens, the contracts and the MCP server when the page is built. Every chart draws one
 * mark per thing counted, so each picture adds up to its number.
 */
export function proofMetrics() {
  const checks = evaluatePairs();
  // How many times over its own minimum (4.5 for text, 3 for controls) each check lands. 1 is a bare pass.
  const margins = checks.map((c) => c.ratio / c.min);
  const top = Math.ceil(Math.max(...margins));
  const columns = Array<number>(COLUMNS).fill(0);
  for (const m of margins) columns[Math.min(COLUMNS - 1, Math.max(0, Math.floor(((m - 1) / (top - 1)) * COLUMNS)))]! += 1;

  const props = catalog.map((c) => {
    const all = Object.values(c.props.shape) as { safeParse: (v: unknown) => { success: boolean } }[];
    return { title: c.title, total: all.length, required: all.filter((p) => !p.safeParse(undefined).success).length };
  });
  const required = sum(props.map((p) => p.required));
  const propCount = sum(props.map((p) => p.total));

  const keys = catalog.flatMap((c) => c.a11y.keyboard.map((k) => ({ component: c.title, label: keycap(k.keys) })));
  const most = catalog.reduce((a, b) => (b.a11y.keyboard.length > a.a11y.keyboard.length ? b : a));

  const tools = Object.entries(TOOL_INPUTS).map(([name, inputs]) => ({ name, inputs: inputs.join(", ") }));

  return {
    contrast: { label: "Contrast checks", value: checks.length, caption: `${checks.filter((c) => !c.pass).length} below the WCAG minimum`, columns, top },
    components: { label: "Components", value: catalog.length, caption: "One contract each", names: catalog.map((c) => c.name) },
    props: { label: "Props", value: propCount, caption: `${required} required, ${propCount - required} optional`, rows: props },
    keys: { label: "Key bindings", value: keys.length, caption: `${most.a11y.keyboard.length} in ${most.title}`, keys, most: most.title },
    themes: { label: "Themes", value: THEMES.length, caption: `${sentence(THEMES[0]!)} by default`, themes: THEMES.map((id) => ({ id, title: sentence(id) })) },
    tools: { label: "MCP tools", value: tools.length, caption: "All read-only", tools },
  };
}

export type ProofMetrics = ReturnType<typeof proofMetrics>;
