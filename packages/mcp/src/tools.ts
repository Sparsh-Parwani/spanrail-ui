import { catalog, findComponent, installCommand, propsJsonSchema } from "@spanrail/catalog";
import { propRows } from "@spanrail/catalog/llms";
import { contrastRatio, THEMES, type ThemeName } from "@spanrail/tokens/contrast";
import { TAILWIND_COLORS } from "@spanrail/tokens/tailwind-map";
import tokens from "@spanrail/tokens/tokens.json" with { type: "json" };

/** Raised for caller mistakes. The server turns it into an `isError` tool result. */
export class ToolError extends Error {}

const names = catalog.map((c) => c.name);

function levenshtein(a: string, b: string): number {
  const dp = Array.from({ length: a.length + 1 }, (_, i) => [i, ...Array<number>(b.length).fill(0)]);
  for (let j = 1; j <= b.length; j++) dp[0]![j] = j;
  for (let i = 1; i <= a.length; i++)
    for (let j = 1; j <= b.length; j++)
      dp[i]![j] = Math.min(dp[i - 1]![j]! + 1, dp[i]![j - 1]! + 1, dp[i - 1]![j - 1]! + (a[i - 1] === b[j - 1] ? 0 : 1));
  return dp[a.length]![b.length]!;
}

export function closest(input: string, candidates: string[], max = 3): string[] {
  return candidates
    .map((c) => ({ c, d: levenshtein(input.toLowerCase(), c.toLowerCase()) }))
    .filter((x) => x.d <= Math.max(2, Math.floor(x.c.length / 3)))
    .sort((a, b) => a.d - b.d)
    .slice(0, max)
    .map((x) => x.c);
}

export function listComponents() {
  return catalog.map((c) => ({
    name: c.name,
    component: c.component,
    title: c.title,
    purpose: c.purpose,
    whenToUse: c.whenToUse,
    whenNotToUse: c.whenNotToUse,
    install: installCommand(c.name),
  }));
}

export function getComponent(name: string) {
  const c = findComponent(name);
  if (!c) {
    const hint = closest(name, [...names, ...catalog.map((x) => x.component)]);
    throw new ToolError(`Unknown component "${name}".${hint.length ? ` Did you mean: ${hint.join(", ")}?` : ""} Available: ${names.join(", ")}.`);
  }
  return {
    name: c.name,
    component: c.component,
    title: c.title,
    purpose: c.purpose,
    install: installCommand(c.name),
    importHint: `import { ${c.component} } from "@/components/${c.name}"`,
    props: propRows(c.name),
    propsJsonSchema: propsJsonSchema(c),
    callbacks: c.callbacks,
    optionalCallbacks: c.optionalCallbacks ?? [],
    a11y: c.a11y,
    examples: c.examples,
    tokens: c.tokens,
    dependencies: c.dependencies,
    registryDependencies: c.registryDependencies,
    rules: [
      "Pass only the listed props. Unknown props are errors.",
      "Use the Base UI render prop for composition. Never use asChild.",
      "Colors come from token utilities only. No hex, rgb or arbitrary color values.",
    ],
  };
}

const STOP = new Set(["a", "an", "the", "to", "for", "of", "and", "or", "in", "on", "with", "my", "i", "need", "want", "build", "make", "create", "add", "show", "ui", "component", "that", "when", "is", "are", "be", "it", "this", "how", "do", "can", "we", "our", "user", "users"]);

export function suggestComponent(intent: string) {
  const words = intent.toLowerCase().match(/[a-z0-9]+/g)?.filter((w) => w.length > 1 && !STOP.has(w)) ?? [];
  if (words.length === 0) throw new ToolError("Describe what you want to build in a few words, e.g. 'let a human approve a risky agent action'.");
  const scored = catalog
    .map((c) => {
      const fields: [string, number][] = [
        [c.name.replace(/-/g, " "), 4],
        [c.title, 4],
        [c.keywords.join(" "), 3],
        [c.whenToUse.join(" "), 2],
        [c.purpose, 1],
      ];
      const reasons = new Set<string>();
      let score = 0;
      for (const w of words) {
        for (const [text, weight] of fields) {
          const hay = text.toLowerCase();
          if (hay.includes(w) || (w.length > 4 && hay.includes(w.slice(0, -1)))) {
            score += weight;
            reasons.add(w);
          }
        }
      }
      return { name: c.name, component: c.component, purpose: c.purpose.split(". ")[0] + ".", score, matched: [...reasons], install: installCommand(c.name) };
    })
    .filter((s) => s.score > 0)
    .sort((a, b) => b.score - a.score || a.name.localeCompare(b.name))
    .slice(0, 3);
  return { intent, matches: scored, note: scored.length ? "Call get_component for the exact props before writing code." : "No component matches. Use plain shadcn/ui primitives for this." };
}

function themeOf(theme: string | undefined): ThemeName {
  const t = (theme ?? "obsidian") as ThemeName;
  if (!THEMES.includes(t)) throw new ToolError(`Unknown theme "${theme}". Themes: ${THEMES.join(", ")}.`);
  return t;
}

export function getTokens(theme?: string) {
  const t = themeOf(theme);
  const values = tokens.themes[t] as Record<string, string>;
  const utilityFor = new Map<string, string>();
  for (const [suffix, token] of Object.entries(TAILWIND_COLORS)) utilityFor.set(token, suffix);
  return {
    theme: t,
    themes: THEMES,
    switchWith: 'Set data-theme="obsidian" | "light" | "high-contrast" on <html>.',
    tokens: Object.entries(values).map(([name, value]) => ({
      name,
      cssVar: `--${name}`,
      value,
      tailwindColor: utilityFor.get(name) ?? null,
      example: utilityFor.has(name) ? `bg-${utilityFor.get(name)} / text-${utilityFor.get(name)} / border-${utilityFor.get(name)}` : null,
    })),
    rules: ["Use token utilities. Never hard-code colors.", "Pair text tokens only with backgrounds listed by check_contrast as passing.", "Status is never conveyed by color alone."],
  };
}

export function checkContrast(fg: string, bg: string, theme?: string) {
  const t = themeOf(theme);
  let ratio: number;
  try {
    ratio = contrastRatio(fg, bg, t);
  } catch {
    throw new ToolError(`Could not parse "${fg}" or "${bg}". Use a token name (e.g. ink-secondary), or a CSS color (#rrggbb, oklch(...), rgb(...)).`);
  }
  return {
    theme: t,
    fg,
    bg,
    ratio,
    passes: { normalText: ratio >= 4.5, largeText: ratio >= 3, uiComponent: ratio >= 3, enhancedAAA: ratio >= 7 },
    note: "WCAG 2.x relative luminance contrast. Alpha is ignored: pass the color as it appears over its backdrop.",
  };
}
