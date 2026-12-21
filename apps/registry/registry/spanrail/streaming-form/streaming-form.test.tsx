import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it, vi } from "vitest";
import type { z } from "zod";
import { FallbackBoundary, StreamingForm, parsePartialJson, type StreamingFormProps } from "./streaming-form";
import { streamingFormMeta } from "./streaming-form.meta";

type Serializable = Omit<StreamingFormProps, "onSubmit">;
type FromMeta = z.input<typeof streamingFormMeta.props>;
type Assert<T extends true> = T;
export type _A = Assert<FromMeta extends Serializable ? true : false>;
export type _B = Assert<Serializable extends FromMeta ? true : false>;

const fields: StreamingFormProps["fields"] = [
  { name: "orderId", label: "Order ID", type: "string", required: true },
  { name: "amountCents", label: "Amount", type: "number", required: true },
  { name: "reason", label: "Reason", type: "enum", options: ["damaged", "late"] },
  { name: "notify", label: "Notify customer", type: "boolean" },
];
const FULL = '{"orderId":"ord_1042","amountCents":48000,"reason":"damaged","notify":true}';

function view(partialJson: string, streaming: boolean, onSubmit = vi.fn()) {
  return <StreamingForm fields={fields} partialJson={partialJson} streaming={streaming} onSubmit={onSubmit} />;
}

describe("parsePartialJson", () => {
  it("parses complete JSON", () => expect(parsePartialJson(FULL)).toEqual(JSON.parse(FULL)));
  it("returns undefined for empty input", () => expect(parsePartialJson("")).toBeUndefined());
  it("closes an open string", () => expect(parsePartialJson('{"orderId":"ord_1')).toEqual({ orderId: "ord_1" }));
  it("keeps a partial number", () => expect(parsePartialJson('{"amountCents": 48')).toEqual({ amountCents: 48 }));
  it("drops a dangling key", () => {
    expect(parsePartialJson('{"orderId":"a","amountCents":')).toEqual({ orderId: "a" });
    expect(parsePartialJson('{"orderId":"a","amo')).toEqual({ orderId: "a" });
  });
  it("drops a half-written literal and trailing comma", () => {
    expect(parsePartialJson('{"a":1,"b":tr')).toEqual({ a: 1 });
    expect(parsePartialJson('{"a":1,')).toEqual({ a: 1 });
  });
  it("handles nested structures and a trailing backslash escape", () => {
    expect(parsePartialJson('{"a":{"b":[1,2')).toEqual({ a: { b: [1, 2] } });
    expect(parsePartialJson('{"a":"x\\')).toEqual({ a: "x" });
  });
  it("yields every prefix of a real payload without throwing", () => {
    for (let i = 0; i <= FULL.length; i++) expect(() => parsePartialJson(FULL.slice(0, i))).not.toThrow();
  });
});

describe("StreamingForm", () => {
  it("renders every field from the first frame and never adds or removes nodes while streaming", () => {
    const { container, rerender } = render(view("", true));
    const shape = () => [...container.querySelectorAll("label, input, select, p")].map((n) => n.tagName + (n.getAttribute("id") ?? "")).join("|");
    const initial = shape();
    expect(screen.getAllByRole("textbox").length).toBe(2);
    for (let i = 1; i <= FULL.length; i++) {
      rerender(view(FULL.slice(0, i), i < FULL.length));
      expect(shape()).toBe(initial);
    }
    expect(screen.getByLabelText(/order id/i)).toHaveValue("ord_1042");
    expect(screen.getByLabelText(/amount/i)).toHaveValue("48000");
    expect(screen.getByLabelText(/reason/i)).toHaveValue("damaged");
    expect(screen.getByLabelText(/notify/i)).toBeChecked();
  });

  it("is read-only and cannot submit while streaming", async () => {
    const onSubmit = vi.fn();
    render(view('{"orderId":"or', true, onSubmit));
    expect(screen.getByLabelText(/order id/i)).toHaveAttribute("readonly");
    expect(screen.getByRole("button", { name: "Submit" })).toBeDisabled();
    expect(screen.getByRole("status")).toHaveTextContent(/receiving/i);
  });

  it("lets the reviewer correct values after the stream and submits typed values", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(view(FULL, false, onSubmit));
    const amount = screen.getByLabelText(/amount/i);
    await user.clear(amount);
    await user.type(amount, "20000");
    await user.click(screen.getByRole("button", { name: "Submit" }));
    expect(onSubmit).toHaveBeenCalledWith({ orderId: "ord_1042", amountCents: 20000, reason: "damaged", notify: true });
  });

  it("validates required and numeric fields, announcing errors", async () => {
    const user = userEvent.setup();
    const onSubmit = vi.fn();
    render(view('{"amountCents":"abc"}', false, onSubmit));
    await user.click(screen.getByRole("button", { name: "Submit" }));
    expect(onSubmit).not.toHaveBeenCalled();
    const alerts = screen.getAllByRole("alert").map((a) => a.textContent);
    expect(alerts).toContain("Order ID is required.");
    expect(alerts).toContain("Amount must be a number.");
    expect(screen.getByLabelText(/order id/i)).toHaveAttribute("aria-invalid", "true");
  });

  it("falls back to raw JSON when the finished stream is not an object", () => {
    render(view("[1,2,3]", false));
    expect(screen.getByRole("alert")).toHaveTextContent(/not a json object/i);
    expect(screen.getByLabelText("Raw tool arguments")).toHaveTextContent("[1,2,3]");
  });

  it("boundary shows raw JSON when a child throws", () => {
    const spy = vi.spyOn(console, "error").mockImplementation(() => {});
    const Boom = () => {
      throw new Error("render failed");
    };
    render(
      <FallbackBoundary raw='{"a":1}'>
        <Boom />
      </FallbackBoundary>,
    );
    expect(screen.getByRole("alert")).toHaveTextContent(/could not render/i);
    expect(screen.getByLabelText("Raw tool arguments")).toHaveTextContent('{"a":1}');
    spy.mockRestore();
  });

  for (const [name, json, streaming] of [
    ["empty streaming", "", true],
    ["mid-stream", '{"orderId":"ord', true],
    ["complete", FULL, false],
    ["fallback", "[1]", false],
  ] as const) {
    it(`axe: ${name}`, async () => {
      const { container } = render(view(json, streaming));
      expect(await axe(container)).toHaveNoViolations();
    });
  }
});
