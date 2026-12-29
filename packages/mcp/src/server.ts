import { McpServer, ResourceTemplate } from "@modelcontextprotocol/server";
import { catalog, findComponent } from "@spanrail/catalog";
import { renderLlmsFull, renderLlmsTxt } from "@spanrail/catalog/llms";
import { z } from "zod";
import { checkContrast, getComponent, getTokens, listComponents, suggestComponent, ToolError } from "./tools";
import { MAX_CODE_CHARS } from "./limits";

export const VERSION = "0.2.0";

/** Every tool the server registers, with its inputs. server.test.ts checks this list against the running server. */
export const TOOL_INPUTS = {
  list_components: [],
  get_component: ["name"],
  suggest_component: ["intent"],
  validate_usage: ["code"],
  get_tokens: ["theme"],
  check_contrast: ["fg", "bg", "theme"],
} as const;

type Result = { content: { type: "text"; text: string }[]; isError?: boolean };
const json = (v: unknown): Result => ({ content: [{ type: "text", text: JSON.stringify(v) }] });

async function guarded(fn: () => unknown): Promise<Result> {
  try {
    return json(await fn());
  } catch (e) {
    if (e instanceof ToolError) return { content: [{ type: "text", text: e.message }], isError: true };
    // Unexpected: do not leak internals to the caller.
    console.error("spanrail-mcp internal error", e);
    return { content: [{ type: "text", text: "Internal error while running this tool." }], isError: true };
  }
}

export function createServer({ baseUrl = "https://spanrail-ui.vercel.app" }: { baseUrl?: string } = {}) {
  const server = new McpServer({ name: "spanrail-ui", version: VERSION });
  const readOnly = { readOnlyHint: true, destructiveHint: false, idempotentHint: true, openWorldHint: false } as const;

  server.registerTool(
    "list_components",
    { title: "List components", description: "List every Spanrail UI component with its purpose and when to use it. Start here.", inputSchema: z.object({}), annotations: readOnly },
    () => guarded(() => listComponents()),
  );

  server.registerTool(
    "get_component",
    {
      title: "Get component contract",
      description: "Exact props (with types and required flags), JSON Schema, callbacks, keyboard and a11y rules, valid and invalid examples, and the install command for one component. Call before writing code that uses it.",
      inputSchema: z.object({ name: z.string().min(1).max(64).describe('Component name, e.g. "approval-gate" or "ApprovalGate"') }),
      annotations: readOnly,
    },
    ({ name }) => guarded(() => getComponent(name)),
  );

  server.registerTool(
    "suggest_component",
    {
      title: "Suggest component",
      description: "Given a plain-language goal, return the best matching components. Deterministic keyword matching, no LLM.",
      inputSchema: z.object({ intent: z.string().min(2).max(300) }),
      annotations: readOnly,
    },
    ({ intent }) => guarded(() => suggestComponent(intent)),
  );

  server.registerTool(
    "validate_usage",
    {
      title: "Validate usage",
      description: `Statically check a TSX snippet against the component contracts and accessibility rules: unknown or invalid props, missing required props and callbacks, asChild, hard-coded colors, palette colors, outline-none, icon-only buttons without names, click handlers on non-interactive elements. Run this on code you wrote before returning it. Max ${MAX_CODE_CHARS} characters.`,
      inputSchema: z.object({ code: z.string().min(1).max(MAX_CODE_CHARS) }),
      annotations: readOnly,
    },
    // The TypeScript compiler is large; load it on first use so the other five tools stay light on cold start.
    ({ code }) => guarded(async () => (await import("./validate")).validateUsage(code)),
  );

  server.registerTool(
    "get_tokens",
    {
      title: "Get design tokens",
      description: "Semantic color tokens for a theme with their CSS variables and Tailwind utilities. Themes: obsidian (default), light, high-contrast.",
      inputSchema: z.object({ theme: z.enum(["obsidian", "light", "high-contrast"]).optional() }),
      annotations: readOnly,
    },
    ({ theme }) => guarded(() => getTokens(theme)),
  );

  server.registerTool(
    "check_contrast",
    {
      title: "Check contrast",
      description: "WCAG contrast ratio between two colors. Each may be a token name (ink-secondary), or a CSS color. Reports AA for normal text (4.5), large text and UI (3).",
      inputSchema: z.object({
        fg: z.string().min(1).max(80),
        bg: z.string().min(1).max(80),
        theme: z.enum(["obsidian", "light", "high-contrast"]).optional(),
      }),
      annotations: readOnly,
    },
    ({ fg, bg, theme }) => guarded(() => checkContrast(fg, bg, theme)),
  );

  server.registerResource("llms", "spanrail://llms.txt", { title: "Spanrail UI rules for agents", mimeType: "text/plain" }, async (uri) => ({
    contents: [{ uri: uri.href, mimeType: "text/plain", text: renderLlmsFull(baseUrl) }],
  }));

  server.registerResource(
    "component",
    new ResourceTemplate("spanrail://components/{name}", {
      list: async () => ({ resources: catalog.map((c) => ({ uri: `spanrail://components/${c.name}`, name: c.name, title: c.title, mimeType: "application/json" })) }),
    }),
    { title: "Component contract", mimeType: "application/json" },
    async (uri, variables) => {
      const raw = variables.name;
      const name = Array.isArray(raw) ? raw[0] : raw;
      if (!name || !findComponent(name)) throw new Error(`Unknown component "${name ?? ""}"`);
      return { contents: [{ uri: uri.href, mimeType: "application/json", text: JSON.stringify(getComponent(name), null, 2) }] };
    },
  );

  return server;
}

export { renderLlmsTxt };
