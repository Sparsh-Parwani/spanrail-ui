import { existsSync, readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..");
const FORBIDDEN = /vendor\/|react-bits|SpotlightCard/i;

describe("vendored website code stays out of the registry", () => {
  it("registry.json does not reference vendored files", () => {
    expect(readFileSync(join(root, "registry.json"), "utf8")).not.toMatch(FORBIDDEN);
  });
  it("no built registry item contains vendored code", () => {
    const dir = join(root, "public", "r");
    if (!existsSync(dir)) return;
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".json"))) {
      expect(readFileSync(join(dir, f), "utf8"), f).not.toMatch(FORBIDDEN);
    }
  });
});
