import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import type { z } from "zod";
import { AutonomySlider, zoneFor, DEFAULT_ZONES, type AutonomySliderProps } from "./autonomy-slider";
import { autonomySliderMeta } from "./autonomy-slider.meta";

type Serializable = Omit<AutonomySliderProps, "onValueChange" | "onValueCommit">;
type FromMeta = z.input<typeof autonomySliderMeta.props>;
type Assert<T extends true> = T;
export type _A = Assert<FromMeta extends Serializable ? true : false>;
export type _B = Assert<Serializable extends FromMeta ? true : false>;

function setup(over: Partial<AutonomySliderProps> = {}) {
  const onValueChange = vi.fn();
  const onValueCommit = vi.fn();
  const utils = render(<AutonomySlider label="Agent autonomy" value={40} onValueChange={onValueChange} onValueCommit={onValueCommit} {...over} />);
  return { ...utils, onValueChange, onValueCommit, user: userEvent.setup() };
}

describe("AutonomySlider", () => {
  it("zoneFor picks the first zone whose bound contains the value", () => {
    expect(zoneFor(0, DEFAULT_ZONES).label).toBe("Ask first");
    expect(zoneFor(30, DEFAULT_ZONES).label).toBe("Ask first");
    expect(zoneFor(31, DEFAULT_ZONES).label).toBe("Ask when unsure");
    expect(zoneFor(100, DEFAULT_ZONES).label).toBe("Act autonomously");
    expect(zoneFor(500, DEFAULT_ZONES).label).toBe("Act autonomously");
  });

  it("exposes a named slider whose value text includes the zone", () => {
    setup({ value: 40 });
    const thumb = screen.getByRole("slider", { name: "Agent autonomy" });
    expect(thumb).toHaveAttribute("aria-valuetext", "40%, Ask when unsure");
  });

  it("states the zone as text", () => {
    setup({ value: 85 });
    expect(screen.getByRole("status")).toHaveTextContent("Act autonomously.");
    expect(screen.getByRole("list", { name: /zones/i })).toBeInTheDocument();
  });

  it("changes by keyboard and reports commits", async () => {
    const h = setup({ value: 40 });
    screen.getByRole("slider").focus();
    await h.user.keyboard("{ArrowRight}");
    expect(h.onValueChange).toHaveBeenLastCalledWith(41);
    await h.user.keyboard("{End}");
    expect(h.onValueChange).toHaveBeenLastCalledWith(100);
    expect(h.onValueCommit).toHaveBeenCalled();
  });

  it("does nothing when disabled", async () => {
    const h = setup({ disabled: true });
    screen.getByRole("slider").focus();
    await h.user.keyboard("{ArrowRight}");
    expect(h.onValueChange).not.toHaveBeenCalled();
  });

  it("supports custom zones and units", () => {
    setup({ value: 20, unit: " USD", min: 0, max: 50, zones: [{ upTo: 25, label: "Small" }, { upTo: 50, label: "Large" }] });
    expect(screen.getByRole("slider")).toHaveAttribute("aria-valuetext", "20 USD, Small");
  });

  for (const [name, over] of [["default", {}], ["disabled", { disabled: true }], ["top zone", { value: 95 }]] as [string, Partial<AutonomySliderProps>][]) {
    it(`axe: ${name}`, async () => {
      const { container } = setup(over);
      expect(await axe(container)).toHaveNoViolations();
    });
  }
});
