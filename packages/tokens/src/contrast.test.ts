import { describe, expect, it } from "vitest";
import { contrastRatio, evaluatePairs, THEMES } from "./contrast";

describe("token contrast (WCAG 2.2 AA)", () => {
  const results = evaluatePairs();

  it("covers all three themes", () => {
    expect(THEMES).toEqual(["obsidian", "light", "high-contrast"]);
  });

  for (const r of results) {
    it(`${r.theme}: ${r.fg} on ${r.bg} >= ${r.min}:1 (${r.kind})`, () => {
      expect(r.ratio, `got ${r.ratio}:1`).toBeGreaterThanOrEqual(r.min);
    });
  }

  it("check_contrast resolves token names and raw colors", () => {
    expect(contrastRatio("#000000", "#ffffff", "obsidian")).toBe(21);
    expect(contrastRatio("ink-primary", "bg-canvas", "obsidian")).toBeGreaterThan(15);
  });
});
