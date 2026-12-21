import { catalog, installCommand, propsJsonSchema } from "./index";

function typeOf(s: Record<string, any>): string { // eslint-disable-line @typescript-eslint/no-explicit-any
  if (s.enum) return s.enum.map((v: unknown) => JSON.stringify(v)).join(" | ");
  if (s.anyOf) return s.anyOf.map((x: Record<string, unknown>) => typeOf(x)).join(" | ");
  if (s.type === "array") return `${typeOf(s.items ?? {})}[]`;
  if (s.type === "object") return s.properties ? "object" : "Record<string, unknown>";
  if (typeof s.type === "string") return s.type === "integer" ? "number" : s.type;
  return "unknown";
}

/** Prop rows from the contract, used by docs, llms.txt and the MCP server alike. */
export function propRows(name: string) {
  const meta = catalog.find((c) => c.name === name);
  if (!meta) return [];
  const schema = propsJsonSchema(meta) as { properties?: Record<string, Record<string, unknown>>; required?: string[] };
  const required = new Set(schema.required ?? []);
  const rows = Object.entries(schema.properties ?? {}).map(([prop, s]) => ({
    name: prop,
    type: typeOf(s),
    required: required.has(prop),
  }));
  for (const cb of meta.callbacks) rows.push({ name: cb, type: "function", required: !(meta.optionalCallbacks ?? []).includes(cb) });
  return rows;
}

export function renderLlmsTxt(baseUrl: string): string {
  const lines = [
    "# Spanrail UI",
    "",
    "> Eight accessible React primitives for AI governance UIs, distributed as a shadcn registry. Tokens are OKLCH with three themes (obsidian, light, high-contrast) switched by data-theme on <html>. Use the MCP server to look up exact props and to validate code before you write it.",
    "",
    "## Rules for coding agents",
    "",
    "- Install with the shadcn CLI after adding the @spanrail registry. Do not copy component source by hand.",
    "- Only pass props listed in the component contract. Unknown props, wrong enum values and missing required props are errors.",
    "- Use Base UI `render` prop for composition. Never use `asChild`.",
    "- Color comes from tokens (bg-surface, text-ink-secondary, border-line, text-pass ...). Never hard-code hex, rgb or arbitrary color values.",
    "- Keep touch targets at least 44px, form inputs at least 16px, and never remove focus outlines.",
    "- Status is always conveyed with text, not only color.",
    "",
    "## Setup",
    "",
    `- components.json: "registries": { "@spanrail": "${baseUrl}/r/{name}.json" }`,
    `- Theme tokens: npx shadcn@latest add @spanrail/theme-spanrail`,
    "",
    "## Components",
    "",
    ...catalog.map((c) => `- [${c.title}](${baseUrl}/components/${c.name}): ${c.purpose.split(". ")[0]}.`),
    "",
    "## MCP",
    "",
    `- Remote: ${baseUrl}/mcp (Streamable HTTP, read-only) | Local: npx @spanrail/mcp`,
    "- Tools: list_components, get_component, suggest_component, validate_usage, get_tokens, check_contrast",
    "",
    `Full contracts: ${baseUrl}/llms-full.txt`,
    "",
  ];
  return lines.join("\n");
}

export function renderLlmsFull(baseUrl: string): string {
  const out = [renderLlmsTxt(baseUrl), "---", ""];
  for (const c of catalog) {
    out.push(`# ${c.title} (${c.component})`, "", c.purpose, "", `Install: ${installCommand(c.name)}`, "");
    out.push("## Use when", ...c.whenToUse.map((x) => `- ${x}`), "", "## Do not use when", ...c.whenNotToUse.map((x) => `- ${x}`), "");
    out.push("## Props", "", ...propRows(c.name).map((p) => `- ${p.name}${p.required ? "" : "?"}: ${p.type}${p.type === "function" ? " (callback)" : ""}`), "");
    out.push("## Accessibility", `Pattern: ${c.a11y.pattern}`, `Focus: ${c.a11y.focus}`, "Keyboard:", ...c.a11y.keyboard.map((k) => `- ${k.keys}: ${k.action}`), "");
    out.push("## Valid example", ...c.examples.valid.map((e) => `// ${e.title}\n${e.code}`), "", "## Invalid usage", ...c.examples.invalid.map((e) => `- ${e.code}\n  Why: ${e.why}`), "", "");
  }
  return out.join("\n");
}
