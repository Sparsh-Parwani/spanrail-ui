import { render, screen, act } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { afterEach, describe, expect, it, vi } from "vitest";
import type { z } from "zod";
import { SecretField, type SecretFieldProps } from "./secret-field";
import { secretFieldMeta } from "./secret-field.meta";

type Serializable = Omit<SecretFieldProps, "onDismiss">;
type FromMeta = z.input<typeof secretFieldMeta.props>;
type Assert<T extends true> = T;
export type _A = Assert<FromMeta extends Serializable ? true : false>;
export type _B = Assert<Serializable extends FromMeta ? true : false>;

const SECRET = "sr_live_abcdef1234567890wxyz";
const input = () => screen.getByLabelText("API key") as HTMLInputElement;

afterEach(() => vi.useRealTimers());

describe("SecretField", () => {
  it("is masked by default and reveals on request", async () => {
    const user = userEvent.setup();
    render(<SecretField label="API key" secret={SECRET} />);
    expect(input().type).toBe("password");
    await user.click(screen.getByRole("button", { name: "Reveal" }));
    expect(input().type).toBe("text");
    expect(screen.getByRole("button", { name: "Hide" })).toHaveAttribute("aria-pressed", "true");
  });

  it("copies and announces", async () => {
    const user = userEvent.setup();
    const writeText = vi.spyOn(navigator.clipboard, "writeText").mockResolvedValue();
    render(<SecretField label="API key" secret={SECRET} />);
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(writeText).toHaveBeenCalledWith(SECRET);
    expect(await screen.findByText("Copied to clipboard.")).toBeInTheDocument();
  });

  it("reports a failed copy instead of failing silently", async () => {
    const user = userEvent.setup();
    vi.spyOn(navigator.clipboard, "writeText").mockRejectedValue(new Error("denied"));
    render(<SecretField label="API key" secret={SECRET} />);
    await user.click(screen.getByRole("button", { name: "Copy" }));
    expect(await screen.findByText(/copy failed/i)).toBeInTheDocument();
  });

  it("auto-hides a revealed secret", () => {
    vi.useFakeTimers();
    render(<SecretField label="API key" secret={SECRET} revealSeconds={5} />);
    act(() => screen.getByRole("button", { name: "Reveal" }).click());
    expect(input().type).toBe("text");
    act(() => void vi.advanceTimersByTime(5001));
    expect(input().type).toBe("password");
  });

  it("removes the secret from the DOM after dismiss, even if the prop stays set", async () => {
    const user = userEvent.setup();
    const onDismiss = vi.fn();
    const { container } = render(<SecretField label="API key" secret={SECRET} prefix="sr_live_" last4="wxyz" onDismiss={onDismiss} />);
    await user.click(screen.getByRole("button", { name: "Reveal" }));
    await user.click(screen.getByRole("button", { name: /i have stored/i }));
    expect(onDismiss).toHaveBeenCalledTimes(1);
    expect(container.innerHTML).not.toContain(SECRET);
    expect(input().value).toMatch(/^sr_live_\u2022+wxyz$/);
    expect(input().type).toBe("password");
    expect(screen.queryByRole("button", { name: "Reveal" })).not.toBeInTheDocument();
  });

  it("never renders anything secret when secret is null", () => {
    const { container } = render(<SecretField label="API key" secret={null} prefix="sr_live_" last4="wxyz" />);
    expect(container.innerHTML).not.toContain(SECRET);
    expect(screen.queryByRole("button", { name: "Copy" })).not.toBeInTheDocument();
  });

  it("disables autofill and password managers", () => {
    render(<SecretField label="API key" secret={SECRET} />);
    expect(input()).toHaveAttribute("autocomplete", "off");
    expect(input()).toHaveAttribute("readonly");
  });

  for (const [name, secret] of [["live", SECRET], ["masked", null]] as const) {
    it(`axe: ${name}`, async () => {
      const { container } = render(<SecretField label="API key" secret={secret} prefix="sr_" last4="wxyz" />);
      expect(await axe(container)).toHaveNoViolations();
    });
  }
});
