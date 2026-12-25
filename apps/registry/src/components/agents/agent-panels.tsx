import { Sketch } from "@/components/proof/proof-charts";
import type { AgentRun } from "@/lib/agent-run";

/** Entry order of a row. The motion itself is `.agent-run [data-row]` in globals.css. */
const nth = (i: number) => ({ "--i": i }) as React.CSSProperties;

/** The call an agent makes, on top of what came back. */
function Stage({ tool, input, children }: { tool: string; input: string; children: React.ReactNode }) {
  return (
    <>
      <p className="border-b border-line px-4 py-3.5 font-mono text-[13px] leading-relaxed [overflow-wrap:anywhere] sm:px-6">
        <span className="text-brand-text">{tool}</span>
        <span className="text-ink-secondary">(</span>
        <span className="text-spark">{input}</span>
        <span className="text-ink-secondary">)</span>
      </p>
      {children}
    </>
  );
}

/** One dot per point of the match score. */
export function FindPanel({ intent, matches }: AgentRun["find"]) {
  return (
    <Stage tool="suggest_component" input={`"${intent}"`}>
      <ol className="flex flex-1 flex-col">
        {matches.map((m, i) => (
          <li key={m.name} data-row="" style={nth(i)} className="flex flex-1 items-center gap-4 border-b border-line px-4 py-4 last:border-b-0 sm:gap-6 sm:px-6">
            <Sketch name={m.name} aria-hidden="true" className={`w-20 shrink-0 rounded-xl border bg-subtle sm:w-32 ${i === 0 ? "border-brand" : "border-line"}`} />
            <div className="min-w-0 flex-1">
              <h3 className="text-[16px] font-medium tracking-[-0.015em] sm:text-[18px]">{m.title}</h3>
              <p className="mt-0.5 text-[13px] text-ink-secondary">Matched {m.matched.join(", ")}</p>
              <p className="mt-2.5 flex flex-wrap items-center gap-1">
                <span className="sr-only">Score {m.score}</span>
                {Array.from({ length: m.score }, (_, k) => (
                  <span key={k} data-point="" aria-hidden="true" className={`size-1.5 rounded-full sm:size-2 ${i === 0 ? "bg-brand" : "bg-ink-muted"}`} />
                ))}
                <span aria-hidden="true" className="ml-1.5 font-mono text-[12px] text-ink-secondary">{m.score}</span>
              </p>
            </div>
          </li>
        ))}
      </ol>
    </Stage>
  );
}

/** Every prop and callback of the contract. Optional ones carry TypeScript's question mark. */
export function ReadPanel({ name, props, callbacks, rows }: AgentRun["read"]) {
  const half = Math.ceil(rows.length / 2);
  return (
    <Stage tool="get_component" input={`"${name}"`}>
      <ul className="grid flex-1 px-4 py-2 font-mono text-[12.5px] sm:grid-flow-col sm:grid-cols-2 sm:grid-rows-[repeat(var(--rows),minmax(0,1fr))] sm:gap-x-6 sm:px-6" style={{ "--rows": half } as React.CSSProperties}>
        {rows.map((r, i) => (
          <li key={r.name} data-row="" style={nth(i / 3)} className={`flex min-h-8 min-w-0 items-center justify-between gap-3 border-b border-line last:border-b-0 ${i === half - 1 ? "sm:border-b-0" : ""}`}>
            <span className={r.required ? "text-spark" : "text-ink-primary"}>
              {r.name}
              {r.required ? <span className="sr-only"> (required)</span> : "?"}
            </span>
            <span className="min-w-0 truncate text-ink-secondary">{r.type}</span>
          </li>
        ))}
      </ul>
      <p className="flex flex-wrap justify-between gap-x-4 border-t border-line px-4 py-4 font-mono text-[13px] sm:px-6">
        <span>
          {props} props, {callbacks} callbacks
        </span>
        <span className="text-spark">Amber is required</span>
      </p>
    </Stage>
  );
}

const row = "grid grid-cols-[1.75rem_minmax(0,1fr)] px-4 sm:grid-cols-[2rem_minmax(0,1fr)] sm:px-6";
const code = "whitespace-pre-wrap [overflow-wrap:anywhere] pl-[2ch] -indent-[2ch]";

/** The line with every flagged word underlined, the way an editor shows it. */
function Flagged({ text, words }: { text: string; words: string[] }) {
  if (words.length === 0) return text;
  return text.split(new RegExp(`\\b(${words.join("|")})\\b`)).map((part, i) =>
    words.includes(part) ? (
      <span key={i} className="underline decoration-fail decoration-wavy decoration-1 underline-offset-4">
        {part}
      </span>
    ) : (
      part
    ),
  );
}

/** Each error sits under the line that caused it. */
export function CheckPanel({ lines }: AgentRun["check"]) {
  let order = 0;
  return (
    <Stage tool="validate_usage" input="the first draft">
      <ol aria-label="First draft with its errors" className="flex-1 py-3 font-mono text-[12.5px] leading-[1.5rem]">
        {lines.map((l, n) => (
          <li key={n}>
            <div className={row}>
              <span aria-hidden="true" className="text-ink-muted">{n + 1}</span>
              <code className={code}>
                <Flagged text={l.text} words={[...new Set(l.issues.map((x) => x.word))]} />
              </code>
            </div>
            {l.issues.length > 0 && (
              <ul className="my-1 space-y-0.5">
                {l.issues.map((x) => (
                  <li key={x.rule} data-row="" data-issue="" style={nth(order++)} className={`${row} bg-fail-badge py-1 leading-[1.2rem]`}>
                    <span aria-hidden="true" className="text-fail">×</span>
                    <span className="[overflow-wrap:anywhere]">
                      <span className="text-fail">{x.rule}</span> <span className="text-ink-primary">{x.message}</span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </li>
        ))}
      </ol>
    </Stage>
  );
}

const SIGN = { same: "", cut: "−", new: "+" };
const LINE = { same: "", cut: "bg-fail-badge", new: "bg-pass-badge" };
const INK = { same: "text-ink-muted", cut: "text-fail", new: "text-pass" };

/** What changed between the two drafts, and the second result. */
export function FixPanel({ lines, errors, valid }: AgentRun["fix"]) {
  return (
    <Stage tool="validate_usage" input="the second draft">
      <ol aria-label="What the agent changed" className="flex flex-1 flex-col py-3 font-mono text-[12.5px] leading-[1.75rem]">
        {lines.map((l, i) => (
          <li key={i} data-row={l.kind === "same" ? undefined : ""} style={nth(i / 2)} className={`${row} ${LINE[l.kind]} lg:flex-1 lg:items-center`}>
            <span className={INK[l.kind]}>
              <span aria-hidden="true">{SIGN[l.kind]}</span>
              {l.kind !== "same" && <span className="sr-only">{l.kind === "cut" ? "Removed" : "Added"}</span>}
            </span>
            <code className={code}>{l.text}</code>
          </li>
        ))}
      </ol>
      <p className="flex items-center gap-3 border-t border-line px-4 py-4 font-mono text-[13px] sm:px-6">
        <svg viewBox="0 0 24 24" width="22" height="22" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round" strokeLinejoin="round" className="text-pass">
          <path d="M5 12.5l4.5 4.5L19 7.5" />
        </svg>
        <span className="text-pass">{`valid: ${valid}`}</span>
        <span className="text-ink-secondary">{`errors: ${errors}`}</span>
      </p>
    </Stage>
  );
}
