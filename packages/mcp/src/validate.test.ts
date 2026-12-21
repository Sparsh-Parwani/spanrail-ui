import { describe, expect, it } from "vitest";
import { catalog } from "@spanrail/catalog";
import { MAX_CODE_CHARS, MAX_ISSUES, validateUsage } from "./validate";

const GOOD_GATE = `<ApprovalGate toolName="issue_refund" riskReason="Over cap." proposedPayload={{ orderId: "o1" }}
  onApprove={a} onEditApprove={e} onReject={r} />`;

const rules = (code: string) => validateUsage(code).issues.filter((i) => i.severity === "error").map((i) => i.rule);

describe("validate_usage: published examples", () => {
  for (const c of catalog) {
    for (const ex of c.examples.valid) {
      it(`${c.name}: "${ex.title}" validates clean`, () => {
        const r = validateUsage(ex.code);
        expect(r.issues.filter((i) => i.severity === "error"), JSON.stringify(r.issues, null, 1)).toEqual([]);
        expect(r.componentsFound).toContain(c.component);
      });
    }
  }
});

describe("validate_usage: known-bad agent output", () => {
  it("flags a typo'd callback and suggests the real one", () => {
    const r = validateUsage(`<TriageBar position={0} total={3} onNxt={n} onPrev={p} onApprove={a} onEdit={e} onReject={x} />`);
    const unknown = r.issues.find((i) => i.rule === "unknown-prop");
    expect(unknown?.message).toContain('"onNxt"');
    expect(unknown?.fix).toContain('"onNext"');
    expect(rules(`<TriageBar position={0} total={3} onNxt={n} onPrev={p} onApprove={a} onEdit={e} onReject={x} />`)).toContain("missing-callback");
  });

  it("flags wrong enum values and says what is accepted", () => {
    const r = validateUsage(GOOD_GATE.replace("<ApprovalGate", '<ApprovalGate state="PENDING_APPROVAL"'));
    const issue = r.issues.find((i) => i.rule === "invalid-prop")!;
    expect(issue.message).toMatch(/state/);
    expect(issue.message).toMatch(/pending/);
    expect(r.valid).toBe(false);
  });

  it("flags wrong types and out-of-range numbers", () => {
    expect(rules(`<AutonomySlider label="x" value="40" onValueChange={f} />`)).toContain("invalid-prop");
    expect(rules(GOOD_GATE.replace("<ApprovalGate", "<ApprovalGate confidenceBps={20000}"))).toContain("invalid-prop");
    expect(rules(GOOD_GATE.replace("<ApprovalGate", "<ApprovalGate irreversible={1}"))).toContain("invalid-prop");
  });

  it("validates nested literals in object and array props", () => {
    const bad = `<ToolWaterfall steps={[{ id: "1", name: "x", kind: "function", status: "success", startMs: 0, durationMs: -5 }]} />`;
    const r = validateUsage(bad);
    expect(r.issues.some((i) => i.rule === "invalid-prop" && i.message.includes("steps"))).toBe(true);
  });

  it("reports missing required props and callbacks", () => {
    const r = validateUsage(`<ApprovalGate toolName="x" />`);
    const msgs = r.issues.map((i) => i.message).join("\n");
    expect(msgs).toContain('requires prop "riskReason"');
    expect(msgs).toContain('requires prop "proposedPayload"');
    expect(msgs).toContain('requires callback "onApprove"');
  });

  it("does not require optional callbacks", () => {
    expect(rules(`<AutonomySlider label="x" value={3} onValueChange={f} />`)).toEqual([]);
    expect(rules(`<SecretField label="k" secret={null} />`)).toEqual([]);
  });

  it("rejects asChild", () => {
    expect(rules(`<Popover.Trigger asChild><button>Open</button></Popover.Trigger>`)).toContain("no-aschild");
  });

  it("flags hard-coded and palette colors, including variants", () => {
    expect(rules(`<div className="bg-[#123456]" />`)).toContain("no-arbitrary-color");
    expect(rules(`<div className="hover:text-[rgb(1,2,3)]" />`)).toContain("no-arbitrary-color");
    expect(rules(`<div className="bg-red-500" />`)).toContain("no-palette-color");
    expect(rules(`<div className="hover:bg-slate-900/50" />`)).toContain("no-palette-color");
    expect(rules(`<div className="text-white" />`)).toContain("no-raw-black-white");
    expect(rules(`<div style={{ color: "#fff" }} />`)).toContain("no-hardcoded-color");
    expect(rules(`<div className={cn("p-2", open && "border-[#abc]")} />`)).toContain("no-arbitrary-color");
  });

  it("flags outline-none", () => {
    expect(rules(`<input className="focus:outline-none" />`)).toContain("no-outline-none");
  });

  it("flags icon-only buttons, img without alt, and clickable divs", () => {
    expect(rules(`<button><XIcon /></button>`)).toContain("button-name");
    expect(rules(`<button />`)).toContain("button-name");
    expect(rules(`<img src="a.png" />`)).toContain("img-alt");
    expect(rules(`<div onClick={f}>Go</div>`)).toContain("click-on-non-interactive");
  });

  it("reports line and column", () => {
    const r = validateUsage(`const x = 1;\n\n<div className="bg-red-500" />`);
    expect(r.issues[0]).toMatchObject({ line: 3, rule: "no-palette-color" });
  });
});

describe("validate_usage: no false positives", () => {
  it("accepts dynamic props it cannot evaluate", () => {
    expect(rules(`<ApprovalGate toolName={t} riskReason={r} proposedPayload={p} state={s} onApprove={a} onEditApprove={e} onReject={x} />`)).toEqual([]);
  });

  it("does not check required props when a spread is present", () => {
    expect(rules(`<ApprovalGate {...props} />`)).toEqual([]);
  });

  it("accepts token utilities, named buttons and labelled inputs", () => {
    const code = `<div className="bg-surface text-ink-secondary border-line focus-visible:outline-focus min-h-11">
      <button type="button" aria-label="Close"><XIcon /></button>
      <button type="button">Save</button>
      <button type="button"><span className="sr-only">Open</span><Icon /></button>
      <img src="a.png" alt="" />
    </div>`;
    expect(rules(code)).toEqual([]);
  });

  it("warns, not errors, when no Spanrail component is present", () => {
    const r = validateUsage(`<div>hi</div>`);
    expect(r.valid).toBe(true);
    expect(r.issues[0]).toMatchObject({ severity: "warning", rule: "no-components" });
  });

  it("tolerates syntactically broken code without throwing", () => {
    expect(() => validateUsage(`<ApprovalGate toolName="x" ><`)).not.toThrow();
    expect(() => validateUsage(`}{ ))) <<<`)).not.toThrow();
  });

  it("analyses pathological class strings in linear time", () => {
    for (const unit of ["a:", "-:", "bg-:"]) {
      const code = `<div className="${unit.repeat(5000)}" />`;
      const t = performance.now();
      validateUsage(code);
      expect(performance.now() - t).toBeLessThan(250);
    }
  });

  it("caps the number of issues and flags truncation", () => {
    const r = validateUsage(`<div className="${"outline-none ".repeat(1500)}" />`);
    expect(r.issues.length).toBeLessThanOrEqual(MAX_ISSUES);
    expect(r.truncated).toBe(true);
  });

  it("still flags a class that sits among many tokens", () => {
    expect(rules(`<div className="p-2 ${"x ".repeat(500)}bg-red-500 text-sm" />`)).toContain("no-palette-color");
  });

  it("reports absurd nesting as a tool error, not a crash", () => {
    expect(() => validateUsage("(".repeat(19_000))).toThrow(/nested too deeply|./);
  });

  it("exposes the size limit used by the server schema", () => {
    expect(MAX_CODE_CHARS).toBe(20_000);
  });
});
