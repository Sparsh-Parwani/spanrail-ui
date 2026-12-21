import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import type { z } from "zod";
import { TriageBar, type TriageBarProps } from "./triage-bar";
import { triageBarMeta } from "./triage-bar.meta";

type Serializable = Omit<TriageBarProps, "onNext" | "onPrev" | "onApprove" | "onEdit" | "onReject">;
type FromMeta = z.input<typeof triageBarMeta.props>;
type Assert<T extends true> = T;
export type _A = Assert<FromMeta extends Serializable ? true : false>;
export type _B = Assert<Serializable extends FromMeta ? true : false>;

function setup(over: Partial<TriageBarProps> = {}) {
  const h = { onNext: vi.fn(), onPrev: vi.fn(), onApprove: vi.fn(), onEdit: vi.fn(), onReject: vi.fn() };
  const utils = render(<TriageBar position={1} total={5} {...h} {...over} />);
  return { ...utils, ...h, user: userEvent.setup() };
}

describe("TriageBar", () => {
  it("maps J/K/A/E/R to actions", async () => {
    const h = setup();
    await h.user.keyboard("jkaer");
    expect(h.onNext).toHaveBeenCalledTimes(1);
    expect(h.onPrev).toHaveBeenCalledTimes(1);
    expect(h.onApprove).toHaveBeenCalledTimes(1);
    expect(h.onEdit).toHaveBeenCalledTimes(1);
    expect(h.onReject).toHaveBeenCalledTimes(1);
  });

  it("ignores keys while typing in a field", async () => {
    const h = setup();
    render(<input aria-label="note" />);
    await h.user.click(screen.getByLabelText("note"));
    await h.user.keyboard("jkaer");
    expect(h.onApprove).not.toHaveBeenCalled();
    expect(h.onNext).not.toHaveBeenCalled();
  });

  it("ignores keys inside an open dialog and with modifiers", async () => {
    const h = setup();
    render(<div role="dialog" aria-label="d"><button>inside</button></div>);
    screen.getByText("inside").focus();
    await h.user.keyboard("a");
    expect(h.onApprove).not.toHaveBeenCalled();
    screen.getByText("inside").blur();
    await h.user.keyboard("{Control>}a{/Control}");
    expect(h.onApprove).not.toHaveBeenCalled();
  });

  it("read-only roles can navigate but not decide", async () => {
    const h = setup({ canDecide: false });
    await h.user.keyboard("ja");
    expect(h.onNext).toHaveBeenCalledTimes(1);
    expect(h.onApprove).not.toHaveBeenCalled();
    expect(screen.getByRole("button", { name: /^approve/i })).toBeDisabled();
  });

  it("disables decisions while submitting", async () => {
    const h = setup({ isSubmitting: true });
    await h.user.keyboard("r");
    expect(h.onReject).not.toHaveBeenCalled();
  });

  it("shortcuts={false} leaves keys alone", async () => {
    const h = setup({ shortcuts: false });
    await h.user.keyboard("a");
    expect(h.onApprove).not.toHaveBeenCalled();
  });

  it("states position and batch size as text", () => {
    setup({ position: 2, total: 9, selectedCount: 3 });
    expect(screen.getByRole("status")).toHaveTextContent("3 of 9 · 3 selected");
    expect(screen.getByRole("button", { name: /approve 3/i })).toBeInTheDocument();
  });

  it("roves focus with arrow keys, Home and End", async () => {
    const h = setup();
    screen.getByRole("button", { name: /^previous/i }).focus();
    await h.user.keyboard("{ArrowRight}");
    expect(screen.getByRole("button", { name: /^next/i })).toHaveFocus();
    await h.user.keyboard("{End}");
    expect(screen.getByRole("button", { name: /^reject/i })).toHaveFocus();
    await h.user.keyboard("{Home}");
    expect(screen.getByRole("button", { name: /^previous/i })).toHaveFocus();
  });

  it("handles an empty queue", () => {
    setup({ position: 0, total: 0 });
    expect(screen.getByRole("status")).toHaveTextContent("Queue empty");
    expect(screen.getByRole("button", { name: /^approve/i })).toBeDisabled();
  });

  for (const [name, over] of [
    ["default", {}],
    ["read-only", { canDecide: false }],
    ["empty", { total: 0, position: 0 }],
    ["batch", { selectedCount: 4 }],
  ] as [string, Partial<TriageBarProps>][]) {
    it(`axe: ${name}`, async () => {
      const { container } = setup(over);
      expect(await axe(container)).toHaveNoViolations();
    });
  }
});
