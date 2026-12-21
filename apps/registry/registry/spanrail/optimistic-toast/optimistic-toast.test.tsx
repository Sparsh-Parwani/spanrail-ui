import { act, render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import type { z } from "zod";
import { OptimisticToaster, useOptimisticAction, type OptimisticToasterProps } from "./optimistic-toast";
import { optimisticToastMeta } from "./optimistic-toast.meta";

type FromMeta = z.input<typeof optimisticToastMeta.props>;
type Assert<T extends true> = T;
export type _A = Assert<FromMeta extends OptimisticToasterProps ? true : false>;
export type _B = Assert<OptimisticToasterProps extends FromMeta ? true : false>;

// sonner keeps its toast store at module level, so every test uses a unique label to avoid
// matching toasts left over from earlier tests.
function Harness({ commit, inject = false, onRollback, label }: { commit: () => Promise<void>; inject?: boolean; onRollback?: (e: Error) => void; label: string }) {
  const { optimistic, run, pending } = useOptimisticAction(false, (_s: boolean, next: boolean) => next);
  return (
    <>
      <OptimisticToaster />
      <p data-testid="value">{optimistic ? "archived" : "active"}</p>
      <p data-testid="pending">{pending ? "pending" : "idle"}</p>
      <button
        onClick={() =>
          void run(true, commit, {
            successMessage: `${label} archived`,
            failureMessage: `Could not archive ${label}`,
            failureInjection: inject,
            onRollback,
          })
        }
      >
        Archive
      </button>
    </>
  );
}

describe("useOptimisticAction", () => {
  it("applies the change immediately, before the server answers", async () => {
    const user = userEvent.setup();
    let release!: () => void;
    const commit = vi.fn(() => new Promise<void>((r) => (release = r)));
    render(<Harness label="t-immediate" commit={commit} />);
    await user.click(screen.getByText("Archive"));
    expect(screen.getByTestId("value")).toHaveTextContent("archived");
    expect(screen.getByTestId("pending")).toHaveTextContent("pending");
    await act(async () => release());
  });

  it("rolls back, names the reason and calls onRollback when the server rejects", async () => {
    const user = userEvent.setup();
    const onRollback = vi.fn();
    const commit = vi.fn().mockRejectedValue(new Error("403 forbidden"));
    render(<Harness label="t-rollback" commit={commit} onRollback={onRollback} />);
    await user.click(screen.getByText("Archive"));
    expect(await screen.findByText(/could not archive t-rollback: 403 forbidden\. change rolled back\./i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("value")).toHaveTextContent("active"));
    expect(onRollback).toHaveBeenCalledWith(expect.objectContaining({ message: "403 forbidden" }));
  });

  it("failure injection rolls back without calling the server", async () => {
    const user = userEvent.setup();
    const commit = vi.fn().mockResolvedValue(undefined);
    render(<Harness label="t-inject" commit={commit} inject />);
    await user.click(screen.getByText("Archive"));
    expect(await screen.findByText(/could not archive t-inject: injected failure/i)).toBeInTheDocument();
    await waitFor(() => expect(screen.getByTestId("value")).toHaveTextContent("active"));
    expect(commit).not.toHaveBeenCalled();
  });

  it("injected failure shows the optimistic state first, then reverts", async () => {
    const user = userEvent.setup();
    render(<Harness label="t-visible" commit={vi.fn()} inject />);
    await user.click(screen.getByText("Archive"));
    expect(screen.getByTestId("value")).toHaveTextContent("archived");
    await screen.findByText(/could not archive t-visible/i);
    await waitFor(() => expect(screen.getByTestId("value")).toHaveTextContent("active"));
  });

  it("success toast on commit", async () => {
    const user = userEvent.setup();
    render(<Harness label="t-success" commit={vi.fn().mockResolvedValue(undefined)} />);
    await user.click(screen.getByText("Archive"));
    expect(await screen.findByText("t-success archived")).toBeInTheDocument();
  });

  it("Retry re-runs the commit without injection", async () => {
    const user = userEvent.setup();
    const commit = vi.fn().mockResolvedValue(undefined);
    render(<Harness label="t-retry" commit={commit} inject />);
    await user.click(screen.getByText("Archive"));
    await screen.findByText(/could not archive t-retry/i);
    const toastEl = screen.getByText(/could not archive t-retry/i).closest("li") as HTMLElement;
    await user.click(within(toastEl).getByRole("button", { name: "Retry" }));
    await waitFor(() => expect(commit).toHaveBeenCalledTimes(1));
  });

  it("axe: toaster with a visible toast", async () => {
    const user = userEvent.setup();
    const { container } = render(<Harness label="t-axe" commit={vi.fn().mockRejectedValue(new Error("boom"))} />);
    await user.click(screen.getByText("Archive"));
    await screen.findByText(/t-axe: boom/);
    expect(await axe(container)).toHaveNoViolations();
  });
});
