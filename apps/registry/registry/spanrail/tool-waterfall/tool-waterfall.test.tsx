import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { ToolWaterfall, formatMs, type ToolWaterfallProps } from "./tool-waterfall";
import { toolWaterfallMeta } from "./tool-waterfall.meta";

type FromMeta = z.input<typeof toolWaterfallMeta.props>;
type Assert<T extends true> = T;
export type _A = Assert<FromMeta extends ToolWaterfallProps ? true : false>;
export type _B = Assert<ToolWaterfallProps extends FromMeta ? true : false>;

const steps: ToolWaterfallProps["steps"] = [
  { id: "plan", name: "plan", kind: "llm", status: "ok", startMs: 0, durationMs: 820 },
  {
    id: "refund",
    name: "issue_refund",
    kind: "tool",
    status: "pending_approval",
    startMs: 820,
    durationMs: 1200,
    args: { orderId: "ord_1042", amountCents: 48000 },
    children: [{ id: "check", name: "policy_check", kind: "guardrail", status: "error", startMs: 830, durationMs: 90, error: "Over spend cap" }],
  },
  { id: "bad", name: "lookup", kind: "retrieval", status: "running", startMs: 5000, durationMs: 500 },
];

describe("ToolWaterfall", () => {
  it("writes status and duration as text for every row", () => {
    render(<ToolWaterfall steps={steps} />);
    expect(screen.getByText("Awaiting approval")).toBeInTheDocument();
    expect(screen.getByText("Running")).toBeInTheDocument();
    expect(screen.getByText("820ms")).toBeInTheDocument();
    expect(screen.getByText("1.20s")).toBeInTheDocument();
  });

  it("expands args and nested children with aria-expanded", async () => {
    const user = userEvent.setup();
    render(<ToolWaterfall steps={steps} />);
    const row = screen.getByRole("button", { name: /issue_refund/ });
    expect(row).toHaveAttribute("aria-expanded", "false");
    await user.click(row);
    expect(row).toHaveAttribute("aria-expanded", "true");
    expect(screen.getByLabelText("Arguments")).toHaveTextContent('"amountCents": 48000');
    const child = screen.getByRole("button", { name: /policy_check/ });
    await user.click(child);
    expect(screen.getByRole("alert")).toHaveTextContent("Over spend cap");
    await user.click(row);
    expect(screen.queryByText("policy_check")).not.toBeInTheDocument();
  });

  it("rows without details are not buttons", () => {
    render(<ToolWaterfall steps={steps} />);
    expect(screen.queryByRole("button", { name: /^plan/ })).not.toBeInTheDocument();
    expect(screen.getByText("plan")).toBeInTheDocument();
  });

  it("honours defaultExpandedIds", () => {
    render(<ToolWaterfall steps={steps} defaultExpandedIds={["refund"]} />);
    expect(screen.getByRole("button", { name: /issue_refund/ })).toHaveAttribute("aria-expanded", "true");
  });

  it("scales bars proportionally and clamps out-of-range steps", () => {
    render(<ToolWaterfall steps={steps} totalMs={1000} />);
    const bar = screen.getByRole("img", { name: /plan started at 0ms/ }).firstElementChild as HTMLElement;
    expect(bar.style.left).toBe("0%");
    expect(bar.style.width).toBe("82%");
    const late = screen.getByRole("img", { name: /lookup/ }).firstElementChild as HTMLElement;
    expect(parseFloat(late.style.left) + parseFloat(late.style.width)).toBeLessThanOrEqual(100);
  });

  it("select mode: rows are toggle buttons, nested steps are shown and nothing expands inline", async () => {
    const user = userEvent.setup();
    const picked: string[] = [];
    render(<ToolWaterfall steps={steps} selectedId="check" onSelect={(id) => picked.push(id)} />);
    expect(screen.getByRole("button", { name: /policy_check/ })).toHaveAttribute("aria-pressed", "true");
    expect(screen.getByRole("button", { name: /issue_refund/ })).toHaveAttribute("aria-pressed", "false");
    expect(screen.getByRole("button", { name: /^plan/ })).toBeInTheDocument();
    await user.click(screen.getByRole("button", { name: /issue_refund/ }));
    expect(picked).toEqual(["refund"]);
    expect(screen.queryByLabelText("Arguments")).not.toBeInTheDocument();
    expect(screen.queryByRole("button", { expanded: false })).not.toBeInTheDocument();
  });

  it("renders hitl and other kinds and blocked and cached statuses as text", () => {
    render(
      <ToolWaterfall
        steps={[
          { id: "a", name: "approve", kind: "hitl", status: "blocked", startMs: 0, durationMs: 10 },
          { id: "b", name: "lookup", kind: "other", status: "cached", startMs: 10, durationMs: 1 },
        ]}
      />,
    );
    expect(screen.getByText("Approval")).toBeInTheDocument();
    expect(screen.getByText("Blocked")).toBeInTheDocument();
    expect(screen.getByText("Cached")).toBeInTheDocument();
  });

  it("axe: select mode", async () => {
    const { container } = render(<ToolWaterfall steps={steps} selectedId="plan" onSelect={() => {}} />);
    expect(await axe(container)).toHaveNoViolations();
  });

  it("handles an empty run", () => {
    render(<ToolWaterfall steps={[]} />);
    expect(screen.getByText(/no steps recorded/i)).toBeInTheDocument();
  });

  it("formatMs is safe for bad input", () => {
    expect(formatMs(-5)).toBe("0ms");
    expect(formatMs(Number.NaN)).toBe("0ms");
    expect(formatMs(999)).toBe("999ms");
    expect(formatMs(1000)).toBe("1.00s");
  });

  it("axe: collapsed and fully expanded", async () => {
    const user = userEvent.setup();
    const { container } = render(<ToolWaterfall steps={steps} />);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getByRole("button", { name: /issue_refund/ }));
    await user.click(within(container).getByRole("button", { name: /policy_check/ }));
    expect(await axe(container)).toHaveNoViolations();
  });
});
