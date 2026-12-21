import { render, screen, waitFor } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import type { z } from "zod";
import { ApprovalGate, computeChangedKeys, type ApprovalGateProps } from "./approval-gate";
import { approvalGateMeta } from "./approval-gate.meta";

// Contract <-> component drift check. Both directions must be assignable, so a prop added to
// only one side fails `tsc` (run by `pnpm typecheck`).
type Serializable = Omit<ApprovalGateProps, "onApprove" | "onEditApprove" | "onReject">;
type FromMeta = z.input<typeof approvalGateMeta.props>;
type Assert<T extends true> = T;
export type _MetaCoversComponent = Assert<FromMeta extends Serializable ? true : false>;
export type _ComponentCoversMeta = Assert<Serializable extends FromMeta ? true : false>;

const payload = { orderId: "ord_1042", amountCents: 48000, note: "vip" };

function setup(over: Partial<ApprovalGateProps> = {}) {
  const handlers = { onApprove: vi.fn(), onEditApprove: vi.fn(), onReject: vi.fn() };
  const utils = render(
    <ApprovalGate toolName="issue_refund" riskReason="Over the cap." proposedPayload={payload} {...handlers} {...over} />,
  );
  return { ...utils, ...handlers, user: userEvent.setup() };
}

describe("ApprovalGate", () => {
  it("approves in one click when the call is reversible", async () => {
    const { user, onApprove } = setup();
    await user.click(screen.getByRole("button", { name: /^approve/i }));
    expect(onApprove).toHaveBeenCalledTimes(1);
  });

  it("requires the typed phrase before an irreversible call can be approved", async () => {
    const { user, onApprove } = setup({ irreversible: true });
    await user.click(screen.getByRole("button", { name: /^approve/i }));
    expect(onApprove).not.toHaveBeenCalled();

    const confirm = screen.getByRole("button", { name: /confirm and approve/i });
    expect(confirm).toBeDisabled();
    await user.type(screen.getByLabelText(/type approve/i), "approve");
    expect(confirm).toBeEnabled();
    await user.click(confirm);
    expect(onApprove).toHaveBeenCalledTimes(1);
  });

  it("shows a keyed diff for edits and submits the parsed payload", async () => {
    const { user, onEditApprove } = setup();
    await user.click(screen.getByRole("button", { name: /edit payload/i }));
    const box = screen.getByLabelText("Edited JSON payload");
    await user.clear(box);
    await user.click(box);
    await user.paste(JSON.stringify({ ...payload, amountCents: 20000 }));

    const diff = screen.getByRole("list", { name: "Payload diff" });
    expect(diff).toHaveTextContent("amountCents");
    expect(diff).toHaveTextContent("was 48000");
    expect(diff).toHaveTextContent("now 20000");

    await user.click(screen.getByRole("button", { name: /approve edited request/i }));
    expect(onEditApprove).toHaveBeenCalledWith({ ...payload, amountCents: 20000 }, "Edited 1 field(s).");
  });

  it("blocks submit and announces invalid JSON", async () => {
    const { user, onEditApprove } = setup();
    await user.click(screen.getByRole("button", { name: /edit payload/i }));
    const box = screen.getByLabelText("Edited JSON payload");
    await user.clear(box);
    await user.click(box);
    await user.paste("{ nope");
    expect(screen.getByRole("alert")).toHaveTextContent(/json error/i);
    expect(screen.getByRole("button", { name: /approve edited request/i })).toBeDisabled();
    expect(onEditApprove).not.toHaveBeenCalled();
  });

  it("rejects with a trimmed reason", async () => {
    const { user, onReject } = setup();
    await user.click(screen.getByRole("button", { name: /^reject/i }));
    await user.type(screen.getByLabelText(/rejection reason/i), "  too high  ");
    await user.click(screen.getByRole("button", { name: /reject and retry/i }));
    expect(onReject).toHaveBeenCalledWith("too high");
  });

  it("Alt+A / Alt+E / Alt+R drive the gate, Escape cancels", async () => {
    const { user, onApprove } = setup();
    screen.getByRole("button", { name: /^approve/i }).focus();
    await user.keyboard("{Alt>}a{/Alt}");
    expect(onApprove).toHaveBeenCalledTimes(1);

    await user.keyboard("{Alt>}e{/Alt}");
    expect(await screen.findByLabelText("Edited JSON payload")).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByLabelText("Edited JSON payload")).not.toBeInTheDocument());
  });

  it("typing a letter in a field never triggers a decision", async () => {
    const { user, onApprove, onReject } = setup();
    await user.click(screen.getByRole("button", { name: /^reject/i }));
    await user.type(screen.getByLabelText(/rejection reason/i), "aer");
    expect(onApprove).not.toHaveBeenCalled();
    expect(onReject).not.toHaveBeenCalled();
  });

  it("read-only roles get no decision controls", () => {
    setup({ canDecide: false });
    expect(screen.queryByRole("button", { name: /^approve/i })).not.toBeInTheDocument();
    expect(screen.getByText(/read-only role/i)).toBeInTheDocument();
  });

  it("disables decisions while submitting and surfaces an error", () => {
    setup({ isSubmitting: true, error: "Request failed. Nothing was executed." });
    expect(screen.getByRole("button", { name: /^approve/i })).toBeDisabled();
    expect(screen.getByRole("alert")).toHaveTextContent("Nothing was executed");
  });

  it("flags spend and confidence breaches with text, not only color", () => {
    setup({ estimatedImpactCents: 48000, spendThresholdCents: 25000, confidenceBps: 7400, minConfidenceBps: 8500 });
    expect(screen.getByText("Over cap")).toBeInTheDocument();
    expect(screen.getByText("Below minimum")).toBeInTheDocument();
  });

  it("marks edited keys for assistive tech when an edited payload exists", () => {
    setup({ editedPayload: { ...payload, amountCents: 1 } });
    expect(screen.getByText("(edited)")).toBeInTheDocument();
  });

  it("computeChangedKeys detects added, removed and changed keys", () => {
    expect([...computeChangedKeys({ a: 1, b: 2 }, { a: 1, b: 3, c: 4 })].sort()).toEqual(["b", "c"]);
    expect(computeChangedKeys({ a: 1 }, null).size).toBe(0);
  });

  describe("axe", () => {
    const states: [string, Partial<ApprovalGateProps>][] = [
      ["pending", {}],
      ["irreversible with metrics", { irreversible: true, estimatedImpactCents: 48000, spendThresholdCents: 25000, confidenceBps: 7400, minConfidenceBps: 8500 }],
      ["approved", { state: "approved" }],
      ["edited_approved", { state: "edited_approved", editedPayload: { ...payload, amountCents: 1 } }],
      ["rejected", { state: "rejected" }],
      ["read-only", { canDecide: false }],
      ["submitting with error", { isSubmitting: true, error: "Failed" }],
    ];
    for (const [name, over] of states) {
      it(`has no violations: ${name}`, async () => {
        const { container } = setup(over);
        expect(await axe(container)).toHaveNoViolations();
      });
    }

    it("has no violations in edit and reject forms", async () => {
      const { container, user } = setup({ irreversible: true });
      await user.click(screen.getByRole("button", { name: /edit payload/i }));
      expect(await axe(container)).toHaveNoViolations();
      await user.click(screen.getByRole("button", { name: /cancel/i }));
      await user.click(screen.getByRole("button", { name: /^reject/i }));
      expect(await axe(container)).toHaveNoViolations();
    });
  });
});
