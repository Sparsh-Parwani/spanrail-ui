import { render, screen, waitFor, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { axe } from "vitest-axe";
import { describe, expect, it } from "vitest";
import type { z } from "zod";
import { CitationInspector, splitSpan, type CitationInspectorProps } from "./citation-inspector";
import { citationInspectorMeta } from "./citation-inspector.meta";

type FromMeta = z.input<typeof citationInspectorMeta.props>;
type Assert<T extends true> = T;
export type _A = Assert<FromMeta extends CitationInspectorProps ? true : false>;
export type _B = Assert<CitationInspectorProps extends FromMeta ? true : false>;

const TEXT = "All refunds over $250 need manager approval before processing.";
const props: CitationInspectorProps = {
  segments: [
    { text: "Large refunds need sign-off", sourceId: "policy" },
    { text: " and are logged", sourceId: "audit" },
    { text: ", again per policy", sourceId: "policy" },
    { text: "." },
  ],
  sources: [
    { id: "policy", title: "Refund policy v3", url: "https://example.com/policy", text: TEXT, spanStart: 4, spanEnd: 43 },
    { id: "audit", title: "Audit rules", url: "javascript:alert(1)", text: "Every decision is logged.", spanStart: 0, spanEnd: 99 },
  ],
};

describe("CitationInspector", () => {
  it("numbers sources by first appearance and reuses the number", () => {
    render(<CitationInspector {...props} />);
    const markers = screen.getAllByRole("button");
    expect(markers.map((m) => m.getAttribute("aria-label"))).toEqual([
      "Source 1: Refund policy v3",
      "Source 2: Audit rules",
      "Source 1: Refund policy v3",
    ]);
  });

  it("opens by keyboard, highlights the exact span and closes with Escape", async () => {
    const user = userEvent.setup();
    render(<CitationInspector {...props} />);
    const marker = screen.getAllByRole("button")[0]!;
    marker.focus();
    await user.keyboard("{Enter}");
    const dialog = await screen.findByRole("dialog", { name: "Refund policy v3" });
    expect(dialog.querySelector("mark")).toHaveTextContent(TEXT.slice(4, 43));
    expect(within(dialog).getByText(/cited span \(highlighted\)/i)).toBeInTheDocument();
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());
    expect(marker).toHaveFocus();
  });

  it("links only http(s) sources", async () => {
    const user = userEvent.setup();
    render(<CitationInspector {...props} />);
    await user.click(screen.getAllByRole("button")[0]!);
    const link = await screen.findByRole("link");
    expect(link).toHaveAttribute("href", "https://example.com/policy");
    expect(link).toHaveAttribute("rel", "noopener noreferrer");
    await user.keyboard("{Escape}");
    await waitFor(() => expect(screen.queryByRole("dialog")).not.toBeInTheDocument());

    await user.click(screen.getAllByRole("button")[1]!);
    const dialog = await screen.findByRole("dialog", { name: "Audit rules" });
    expect(within(dialog).queryByRole("link")).not.toBeInTheDocument();
    expect(dialog).toHaveTextContent("javascript:alert(1)");
  });

  it("says so when offsets are invalid instead of highlighting garbage", async () => {
    const user = userEvent.setup();
    render(<CitationInspector {...props} />);
    await user.click(screen.getAllByRole("button")[1]!);
    const dialog = await screen.findByRole("dialog");
    expect(dialog).toHaveTextContent(/span unavailable/i);
    expect(dialog.querySelector("mark")).toBeNull();
  });

  it("ignores unknown source ids and renders plain text", () => {
    render(<CitationInspector segments={[{ text: "Orphan claim", sourceId: "missing" }]} sources={[]} />);
    expect(screen.getByText("Orphan claim")).toBeInTheDocument();
    expect(screen.queryByRole("button")).not.toBeInTheDocument();
  });

  it("splitSpan validates bounds", () => {
    expect(splitSpan({ text: "abcdef", spanStart: 1, spanEnd: 3 })).toEqual({ before: "a", span: "bc", after: "def" });
    expect(splitSpan({ text: "abc", spanStart: 2, spanEnd: 2 })).toBeNull();
    expect(splitSpan({ text: "abc", spanStart: 0, spanEnd: 9 })).toBeNull();
    expect(splitSpan({ text: "abc", spanStart: -1, spanEnd: 2 })).toBeNull();
    expect(splitSpan({ text: "abc", spanStart: 0.5, spanEnd: 2 })).toBeNull();
  });

  it("axe: closed and open", async () => {
    const user = userEvent.setup();
    const { container } = render(<CitationInspector {...props} />);
    expect(await axe(container)).toHaveNoViolations();
    await user.click(screen.getAllByRole("button")[0]!);
    await screen.findByRole("dialog");
    // "region" is a page-level rule (content inside landmarks); real pages are checked in Playwright.
    expect(await axe(document.body, { rules: { region: { enabled: false } } })).toHaveNoViolations();
  });
});
