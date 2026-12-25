import { findComponent } from "@spanrail/catalog";
import { validateUsage } from "@spanrail/mcp/src";
import { render } from "@testing-library/react";
import { describe, expect, it, vi } from "vitest";
import { AgentSection } from "@/components/agents/agent-section";
import { agentRun, diffLines, flagged } from "@/lib/agent-run";

const run = await agentRun();
const draft = run.fix.lines.filter((l) => l.kind !== "new").map((l) => l.text);
const second = run.fix.lines.filter((l) => l.kind !== "cut").map((l) => l.text);

describe("agents section", () => {
  it("shows what the validator really says about both drafts", async () => {
    expect(run.check.lines.map((l) => l.text)).toEqual(draft);
    const before = await validateUsage(draft.join("\n"));
    expect(before.errors).toBe(run.check.errors);
    expect(run.check.lines.flatMap((l) => l.issues.map((i) => i.message))).toEqual(before.issues.map((i) => i.message));
    expect((await validateUsage(second.join("\n"))).valid).toBe(true);
    expect(run.fix).toMatchObject({ errors: 0, valid: true });
  });

  it("draws one mark per thing counted", () => {
    // jsdom has no matchMedia; asking for reduced motion keeps the rows settled.
    vi.stubGlobal("matchMedia", () => ({ matches: true }));
    const { container } = render(<AgentSection run={run} />);
    const count = (id: string, mark: string) => container.querySelectorAll(`#agent-panel-${id} ${mark}`).length;
    expect(count("find", "[data-point]")).toBe(run.find.matches.reduce((n, m) => n + m.score, 0));
    expect(count("read", "[data-row]")).toBe(run.read.props + run.read.callbacks);
    expect(run.read.props).toBe(Object.keys(findComponent(run.read.name)!.props.shape).length);
    expect(count("check", "[data-issue]")).toBe(run.check.errors);
    vi.unstubAllGlobals();
  });

  it("underlines the word each error is about", () => {
    for (const l of run.check.lines) for (const i of l.issues) expect(l.text).toContain(i.word);
    expect(run.check.lines.flatMap((l) => l.issues.map((i) => i.word))).toEqual(["ApprovalGate", "ApprovalGate", "payload", "confidenceBps", "bg-red-500", "outline-none"]);
    expect(flagged("  <img />", { column: 3, message: "needs an alt" })).toBe("img");
  });

  it("diffs lines, including at the end", () => {
    expect(diffLines(["a", "b", "c"], ["a", "x", "c", "y"])).toEqual([
      { kind: "same", text: "a" },
      { kind: "cut", text: "b" },
      { kind: "new", text: "x" },
      { kind: "same", text: "c" },
      { kind: "new", text: "y" },
    ]);
  });
});
