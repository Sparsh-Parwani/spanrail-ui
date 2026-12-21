import { readdirSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { catalog, findComponent, installCommand } from "./index";
import { propRows, renderLlmsFull, renderLlmsTxt } from "./llms";
import { THEMES, PAIRS } from "@spanrail/tokens/contrast";

const itemsDir = join(__dirname, "../../../apps/registry/registry/spanrail");

describe("catalog", () => {
  it("lists exactly the components that exist in the registry folder", () => {
    const dirs = readdirSync(itemsDir, { withFileTypes: true }).filter((d) => d.isDirectory()).map((d) => d.name).sort();
    expect(catalog.map((c) => c.name).sort()).toEqual(dirs);
    expect(catalog).toHaveLength(8);
  });

  it("has unique names and component identifiers", () => {
    expect(new Set(catalog.map((c) => c.name)).size).toBe(catalog.length);
    expect(new Set(catalog.map((c) => c.component)).size).toBe(catalog.length);
  });

  it("every contrast pair an a11y block declares exists in the tokens and in all themes", () => {
    const declared = new Set(PAIRS.map((p) => `${p.fg}|${p.bg}`));
    for (const c of catalog) {
      for (const p of c.a11y.contrast) {
        expect(declared.has(`${p.fg}|${p.bg}`), `${c.name}: ${p.fg} on ${p.bg} is not in tokens.json pairs`).toBe(true);
      }
    }
    expect(THEMES).toHaveLength(3);
  });

  it("every token a component lists exists", async () => {
    const tokens = (await import("../../tokens/tokens.json")).default.themes.obsidian as Record<string, string>;
    for (const c of catalog) for (const t of c.tokens) expect(tokens[t], `${c.name} uses unknown token ${t}`).toBeDefined();
  });

  it("find by kebab name or component name, case-insensitively", () => {
    expect(findComponent("approval-gate")?.component).toBe("ApprovalGate");
    expect(findComponent("ApprovalGate")?.name).toBe("approval-gate");
    expect(findComponent("nope")).toBeUndefined();
  });

  it("propRows reflects required props and appends callbacks", () => {
    const rows = propRows("approval-gate");
    expect(rows.find((r) => r.name === "toolName")).toMatchObject({ type: "string", required: true });
    expect(rows.find((r) => r.name === "state")?.type).toContain('"pending"');
    expect(rows.find((r) => r.name === "onApprove")).toMatchObject({ type: "function", required: true });
  });

  it("llms.txt links every component and states the agent rules", () => {
    const txt = renderLlmsTxt("https://example.test");
    for (const c of catalog) expect(txt).toContain(`https://example.test/components/${c.name}`);
    expect(txt).toMatch(/never use `asChild`/i);
    expect(renderLlmsFull("https://example.test")).toContain(installCommand("tool-waterfall"));
  });
});
