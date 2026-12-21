import { execSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { beforeAll, describe, expect, it } from "vitest";
import tokens from "../tokens.json" with { type: "json" };

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
type Item = { cssVars: { theme: Record<string, string> }; css: Record<string, Record<string, string>> };
let item: Item;

// The registry theme item is what `shadcn add` writes into a user's stylesheet, so its CSS must be
// valid on its own. The docs site loads tokens.css directly and would not notice a broken item.
beforeAll(() => {
  execSync("pnpm exec tsx scripts/build.ts", { cwd: root, stdio: "ignore" });
  item = JSON.parse(readFileSync(join(root, "dist", "registry-theme.json"), "utf8"));
}, 60_000);

describe("registry theme item", () => {
  it("defines every token as a real custom property in all three theme selectors", () => {
    const selectors = Object.keys(item.css);
    expect(selectors).toHaveLength(3);
    const names = Object.keys(tokens.themes.obsidian);
    for (const sel of selectors) {
      const props = Object.keys(item.css[sel]!);
      for (const n of names) expect(props, `${sel} is missing --${n}`).toContain(`--${n}`);
      for (const p of props) expect(p === "color-scheme" || p.startsWith("--"), `${sel}: "${p}" is not a custom property`).toBe(true);
    }
  });

  it("maps Tailwind color utilities onto defined variables only", () => {
    const defined = new Set(Object.keys(item.css[Object.keys(item.css)[0]!]!));
    for (const [key, value] of Object.entries(item.cssVars.theme)) {
      expect(key.startsWith("color-")).toBe(true);
      const v = /^var\((--[\w-]+)\)$/.exec(value)?.[1];
      expect(v, `${key} -> ${value}`).toBeDefined();
      expect(defined.has(v!), `${key} points at undefined ${v}`).toBe(true);
    }
  });

  it("uses oklch values", () => {
    for (const block of Object.values(item.css)) for (const [k, v] of Object.entries(block)) if (k.startsWith("--")) expect(v).toMatch(/^oklch\(/);
  });
});
