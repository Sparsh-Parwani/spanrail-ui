import { findComponent } from "@spanrail/catalog";
import { getComponent, suggestComponent, validateUsage, type Issue } from "@spanrail/mcp/src";

const INTENT = "approve or reject a refund";

/** What a coding agent tends to write from memory. Every mistake in it is found by the validator, not listed here. */
const DRAFT = `<ApprovalGate
  toolName="issue_refund"
  riskReason="Refund exceeds the $250 policy cap."
  payload={{ orderId: "ord_1042", amountCents: 48000 }}
  confidenceBps={0.74}
  irreversible
  className="bg-red-500 outline-none"
  onApprove={approve}
  onReject={reject}
/>`;

const FIXED = `<ApprovalGate
  toolName="issue_refund"
  riskReason="Refund exceeds the $250 policy cap."
  proposedPayload={{ orderId: "ord_1042", amountCents: 48000 }}
  confidenceBps={7400}
  irreversible
  onApprove={approve}
  onEditApprove={editApprove}
  onReject={reject}
/>`;

/** The part of a line an issue is about: the word its message names, or the name at its column. */
export function flagged(line: string, issue: Pick<Issue, "column" | "message">): string {
  const rest = line.slice(issue.column - 1);
  const words = rest.match(/[\w-]+/g) ?? [];
  return words.find((w) => issue.message.includes(`"${w}"`) || issue.message.startsWith(`${w} `)) ?? words[0] ?? rest;
}

export type DiffLine = { kind: "same" | "cut" | "new"; text: string };

/** Lines removed from `before` and added in `after`, in reading order, removals first. */
export function diffLines(before: string[], after: string[]): DiffLine[] {
  const out: DiffLine[] = [];
  let read = 0;
  let added: DiffLine[] = [];
  const flush = (until: number) => {
    out.push(...before.slice(read, until).map((text) => ({ kind: "cut" as const, text })), ...added);
    added = [];
  };
  for (const text of after) {
    const match = before.indexOf(text, read);
    if (match === -1) {
      added.push({ kind: "new", text });
      continue;
    }
    flush(match);
    out.push({ kind: "same", text });
    read = match + 1;
  }
  flush(before.length);
  return out;
}

/** The agents section's data: four real calls to the MCP tools, made when the page is built. */
export async function agentRun() {
  const { matches } = suggestComponent(INTENT);
  const best = matches[0]!;
  const contract = getComponent(best.name);
  const draft = await validateUsage(DRAFT);
  const fixed = await validateUsage(FIXED);
  if (draft.valid || !fixed.valid) throw new Error("The agents section needs a draft that fails validate_usage and a fix that passes it.");

  const callbacks = new Set<string>(contract.callbacks);
  return {
    find: {
      intent: INTENT,
      matches: matches.map((m) => ({ name: m.name, title: findComponent(m.name)!.title, score: m.score, matched: m.matched })),
    },
    read: {
      name: best.name,
      props: contract.props.filter((p) => !callbacks.has(p.name)).length,
      callbacks: callbacks.size,
      rows: contract.props.map((p) => ({ name: p.name, required: p.required, type: p.type.replace("Record<string, unknown>", "object") })),
    },
    check: {
      errors: draft.errors,
      lines: DRAFT.split("\n").map((text, i) => ({
        text,
        issues: draft.issues.filter((x) => x.line === i + 1).map((x) => ({ rule: x.rule, message: x.message, word: flagged(text, x) })),
      })),
    },
    fix: { errors: fixed.errors, valid: fixed.valid, lines: diffLines(DRAFT.split("\n"), FIXED.split("\n")) },
  };
}

export type AgentRun = Awaited<ReturnType<typeof agentRun>>;
