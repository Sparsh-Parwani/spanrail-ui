import { catalog } from "@spanrail/catalog";
import { PAIRS, THEMES } from "@spanrail/tokens/contrast";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { ProofBand } from "@/components/proof/proof-band";
import { SKETCHES } from "@/components/proof/proof-charts";
import { keycap, proofMetrics } from "@/lib/metrics";

const metrics = proofMetrics();

describe("proof section", () => {
  it("counts what the sources hold", () => {
    expect(metrics.contrast.value).toBe(PAIRS.length * THEMES.length);
    expect(metrics.contrast.caption).toBe("0 below the WCAG minimum");
    expect(metrics.components.value).toBe(catalog.length);
    expect(metrics.props.value).toBe(catalog.reduce((n, c) => n + Object.keys(c.props.shape).length, 0));
    expect(metrics.keys.value).toBe(catalog.reduce((n, c) => n + c.a11y.keyboard.length, 0));
    expect(metrics.themes.value).toBe(THEMES.length);
  });

  it("draws exactly one mark per thing counted", () => {
    // jsdom has no matchMedia; asking for reduced motion keeps the band settled.
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const { container } = render(<ProofBand metrics={metrics} />);
    for (const m of Object.values(metrics)) {
      const cell = container.querySelector(`[data-metric="${m.label}"]`)!;
      expect(cell.querySelectorAll("[data-mark]"), m.label).toHaveLength(m.value);
    }
    vi.unstubAllGlobals();
  });

  it("has a sketch for every component", () => {
    expect(Object.keys(SKETCHES).sort()).toEqual(catalog.map((c) => c.name).sort());
  });

  it("shortens keys to fit a cap", () => {
    expect(keycap("Arrow Left/Right, Home, End")).toBe("←/→/Home/End");
    expect(keycap("Page Up / Page Down")).toBe("PgUp/PgDn");
    expect(keycap("Alt+A")).toBe("Alt+A");
  });
});
