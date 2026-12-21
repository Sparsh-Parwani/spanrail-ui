"use client";

import { useEffect, useId, useMemo, useRef, useState } from "react";
import { cn } from "@/lib/utils";

export type ApprovalGateState = "pending" | "approved" | "edited_approved" | "rejected" | "completed";

export interface ApprovalGateProps {
  /** Tool the agent wants to call, shown in monospace as the heading. */
  toolName: string;
  agentName?: string;
  /** Why the policy gate stopped this call. Shown verbatim. */
  riskReason: string;
  proposedPayload: Record<string, unknown>;
  /** Payload a human already edited; changed keys are marked in the diff. */
  editedPayload?: Record<string, unknown> | null;
  /** Irreversible calls require typing `confirmPhrase` before they can be approved. */
  irreversible?: boolean;
  confirmPhrase?: string;
  estimatedImpactCents?: number;
  spendThresholdCents?: number;
  /** Model confidence in basis points (0 to 10000). */
  confidenceBps?: number;
  minConfidenceBps?: number;
  state?: ApprovalGateState;
  /** False for read-only roles: decision buttons are replaced by an explanation. */
  canDecide?: boolean;
  /** True while a decision request is in flight. */
  isSubmitting?: boolean;
  /** Enables Alt+A, Alt+E and Alt+R while focus is inside the gate. */
  shortcuts?: boolean;
  /** Set after a failed decision to announce the error and keep the gate open. */
  error?: string | null;
  className?: string;
  onApprove: () => void | Promise<void>;
  onEditApprove: (payload: Record<string, unknown>, note: string) => void | Promise<void>;
  onReject: (note: string) => void | Promise<void>;
}

type Mode = "idle" | "edit" | "reject" | "confirm";

const STATE_BADGE: Record<ApprovalGateState, { label: string; className: string }> = {
  pending: { label: "Pending approval", className: "bg-spark-badge text-spark border-spark/40" },
  approved: { label: "Approved", className: "bg-pass-badge text-pass border-pass/40" },
  edited_approved: { label: "Edited and approved", className: "bg-edited-badge text-edited border-edited/40" },
  rejected: { label: "Rejected", className: "bg-fail-badge text-fail border-fail/40" },
  completed: { label: "Completed", className: "bg-pass-badge text-pass border-pass/40" },
};

export function computeChangedKeys(
  base: Record<string, unknown>,
  edited: Record<string, unknown> | null | undefined,
): Set<string> {
  const changed = new Set<string>();
  if (!edited) return changed;
  for (const key of new Set([...Object.keys(base), ...Object.keys(edited)])) {
    if (JSON.stringify(base[key]) !== JSON.stringify(edited[key])) changed.add(key);
  }
  return changed;
}

function parseObject(text: string): { ok: true; value: Record<string, unknown> } | { ok: false; error: string } {
  try {
    const parsed: unknown = JSON.parse(text);
    if (!parsed || typeof parsed !== "object" || Array.isArray(parsed)) {
      return { ok: false, error: "Payload must be a JSON object." };
    }
    return { ok: true, value: parsed as Record<string, unknown> };
  } catch (err) {
    return { ok: false, error: err instanceof Error ? err.message : "Invalid JSON." };
  }
}

const money = new Intl.NumberFormat("en-US", { style: "currency", currency: "USD" });
const formatCents = (cents: number) => money.format(cents / 100);
const formatBps = (bps: number) => `${(bps / 100).toFixed(1)}%`;
const show = (v: unknown) => (typeof v === "string" ? v : JSON.stringify(v));

const btn =
  "inline-flex min-h-11 items-center justify-center gap-2 rounded-md px-3.5 text-[13px] font-semibold disabled:cursor-not-allowed disabled:opacity-50";
const btnQuiet = "border border-line bg-subtle text-ink-secondary [@media(hover:hover)]:hover:border-line-hover";

export function ApprovalGate({
  toolName,
  agentName,
  riskReason,
  proposedPayload,
  editedPayload = null,
  irreversible = false,
  confirmPhrase = "approve",
  estimatedImpactCents,
  spendThresholdCents,
  confidenceBps,
  minConfidenceBps,
  state = "pending",
  canDecide = true,
  isSubmitting = false,
  shortcuts = true,
  error = null,
  className,
  onApprove,
  onEditApprove,
  onReject,
}: ApprovalGateProps) {
  const uid = useId();
  const rootRef = useRef<HTMLElement>(null);
  const [openMode, setMode] = useState<Mode>("idle");
  const [draft, setDraft] = useState("");
  const [note, setNote] = useState("");
  const [typed, setTyped] = useState("");

  const isPending = state === "pending";
  // Derived: once a decision lands, any open sub-form is closed without an effect.
  const mode: Mode = isPending ? openMode : "idle";
  const badge = STATE_BADGE[state];
  const parsed = useMemo(() => parseObject(draft), [draft]);
  const changed = useMemo(
    () =>
      computeChangedKeys(proposedPayload, mode === "edit" && parsed.ok ? parsed.value : editedPayload),
    [proposedPayload, editedPayload, mode, parsed],
  );
  const exceedsSpend =
    estimatedImpactCents !== undefined && spendThresholdCents !== undefined && estimatedImpactCents > spendThresholdCents;
  const belowConfidence =
    confidenceBps !== undefined && minConfidenceBps !== undefined && confidenceBps < minConfidenceBps;
  const confirmed = !irreversible || typed.trim().toLowerCase() === confirmPhrase.toLowerCase();
  const busy = isSubmitting || !canDecide;

  function enter(next: Mode) {
    setTyped("");
    setMode(next);
    if (next === "edit") setDraft(JSON.stringify(proposedPayload, null, 2));
  }

  function cancel() {
    setMode("idle");
    setNote("");
    setTyped("");
  }

  function approve() {
    if (irreversible && mode !== "confirm") return enter("confirm");
    void onApprove();
  }

  // Focus management: the button that opened a sub-form unmounts, so move focus into the
  // form on open and back to the decision buttons on close. Without this focus falls to <body>
  // and keyboard users (and the Escape/Alt shortcuts) lose the gate.
  const prevMode = useRef<Mode>("idle");
  useEffect(() => {
    const root = rootRef.current;
    const previous = prevMode.current;
    prevMode.current = mode;
    if (!root || previous === mode) return;
    if (mode !== "idle") {
      root.querySelector<HTMLElement>("[data-gate-form] textarea, [data-gate-form] input")?.focus();
    } else if (previous !== "idle" && state === "pending") {
      root.querySelector<HTMLElement>("[data-gate-actions] button:not(:disabled)")?.focus();
    }
  }, [mode, state]);

  useEffect(() => {
    if (!shortcuts || !isPending || !canDecide) return;
    const root = rootRef.current;
    if (!root) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === "Escape" && mode !== "idle") return cancel();
      if (!e.altKey || e.ctrlKey || e.metaKey || mode !== "idle" || isSubmitting) return;
      const k = e.key.toLowerCase();
      if (k !== "a" && k !== "e" && k !== "r") return;
      e.preventDefault();
      if (k === "a") approve();
      else enter(k === "e" ? "edit" : "reject");
    };
    root.addEventListener("keydown", onKey);
    return () => root.removeEventListener("keydown", onKey);
    // approve/enter/cancel close over current state; re-bind on every relevant change.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [shortcuts, isPending, canDecide, mode, isSubmitting, irreversible, proposedPayload]);

  const shown = editedPayload ?? proposedPayload;

  return (
    <section
      ref={rootRef}
      aria-labelledby={`${uid}-title`}
      data-state={state}
      className={cn("flex flex-col rounded-lg border border-line bg-surface text-ink-primary", className)}
    >
      <header className="space-y-1 border-b border-line px-4 py-3">
        <div className="flex flex-wrap items-center gap-2">
          <h2 id={`${uid}-title`} className="font-mono text-[14px] font-semibold">
            {toolName}
          </h2>
          <span className={cn("rounded border px-1.5 py-0.5 font-mono text-[11px]", badge.className)}>
            {badge.label}
          </span>
          {irreversible ? (
            <span className="rounded border border-fail/40 bg-fail-badge px-1.5 py-0.5 font-mono text-[11px] text-fail">
              Irreversible
            </span>
          ) : null}
        </div>
        {agentName ? (
          <p className="text-[12px] text-ink-secondary">
            Agent <span className="font-mono text-ink-primary">{agentName}</span>
          </p>
        ) : null}
      </header>

      <div className="space-y-4 p-4">
        <div className="rounded-lg border border-spark/40 bg-spark-badge p-3.5">
          <p className="text-[12px] font-semibold text-spark">Policy gate</p>
          <p className="mt-1 text-[13px] leading-relaxed">{riskReason}</p>
        </div>

        {estimatedImpactCents !== undefined || confidenceBps !== undefined ? (
          <dl className="grid grid-cols-1 gap-3 sm:grid-cols-2">
            {estimatedImpactCents !== undefined ? (
              <div className="rounded-lg border border-line bg-canvas p-3">
                <dt className="flex justify-between text-[11px] text-ink-muted">
                  <span>Estimated spend</span>
                  {spendThresholdCents !== undefined ? <span>Cap {formatCents(spendThresholdCents)}</span> : null}
                </dt>
                <dd className={cn("mt-1.5 font-mono text-[18px] font-semibold tabular-nums", exceedsSpend && "text-spark")}>
                  {formatCents(estimatedImpactCents)}
                  {exceedsSpend ? <span className="ml-2 text-[11px] font-medium">Over cap</span> : null}
                </dd>
              </div>
            ) : null}
            {confidenceBps !== undefined ? (
              <div className="rounded-lg border border-line bg-canvas p-3">
                <dt className="flex justify-between text-[11px] text-ink-muted">
                  <span>Model confidence</span>
                  {minConfidenceBps !== undefined ? <span>Min {formatBps(minConfidenceBps)}</span> : null}
                </dt>
                <dd
                  className={cn(
                    "mt-1.5 font-mono text-[18px] font-semibold tabular-nums",
                    belowConfidence ? "text-fail" : "text-pass",
                  )}
                >
                  {formatBps(confidenceBps)}
                  {belowConfidence ? <span className="ml-2 text-[11px] font-medium">Below minimum</span> : null}
                </dd>
              </div>
            ) : null}
          </dl>
        ) : null}

        <div className="space-y-2">
          <div className="flex items-center justify-between gap-2">
            <h3 className="text-[12px] font-medium text-ink-secondary">
              {mode === "edit" ? "Edit JSON payload" : "Proposed payload"}
            </h3>
            {changed.size > 0 ? (
              <span className="rounded bg-edited-badge px-2 py-0.5 font-mono text-[11px] text-edited">
                {changed.size} modified {changed.size === 1 ? "key" : "keys"}
              </span>
            ) : null}
          </div>

          {mode === "edit" && isPending ? (
            <div data-gate-form className="space-y-2.5">
              <label htmlFor={`${uid}-draft`} className="sr-only">
                Edited JSON payload
              </label>
              <textarea
                id={`${uid}-draft`}
                value={draft}
                onChange={(e) => setDraft(e.target.value)}
                spellCheck={false}
                rows={9}
                aria-invalid={!parsed.ok}
                aria-describedby={!parsed.ok ? `${uid}-draft-error` : undefined}
                className="w-full rounded-lg border border-control bg-canvas p-3 font-mono text-base leading-relaxed text-ink-primary"
              />
              {!parsed.ok ? (
                <p id={`${uid}-draft-error`} role="alert" className="font-mono text-[12px] text-fail">
                  JSON error: {parsed.error}
                </p>
              ) : changed.size > 0 ? (
                <ul aria-label="Payload diff" className="space-y-1 rounded-lg bg-edited-badge p-3 font-mono text-[12px]">
                  {[...changed].map((key) => (
                    <li key={key} className="break-all">
                      <span className="text-edited">{key}:</span>{" "}
                      <del className="text-fail">
                        <span className="sr-only">was </span>
                        {show(proposedPayload[key]) ?? "undefined"}
                      </del>{" "}
                      <ins className="text-pass no-underline">
                        <span aria-hidden="true">→ </span>
                        <span className="sr-only">now </span>
                        {show(parsed.value[key]) ?? "removed"}
                      </ins>
                    </li>
                  ))}
                </ul>
              ) : null}
            </div>
          ) : (
            <dl className="space-y-1.5 rounded-lg border border-line bg-canvas p-3 font-mono text-[12px]">
              {Object.entries(shown).map(([key, value]) => {
                const edited = changed.has(key);
                return (
                  <div
                    key={key}
                    className={cn("grid grid-cols-[136px_1fr] gap-2 px-2 py-0.5", edited && "rounded bg-edited-badge")}
                  >
                    <dt className={cn("truncate", edited ? "text-edited" : "text-ink-secondary")}>
                      {key}
                      {edited ? <span className="sr-only"> (edited)</span> : null}
                    </dt>
                    <dd className="break-all">{show(value)}</dd>
                  </div>
                );
              })}
            </dl>
          )}
        </div>

        {isPending && (mode === "reject" || mode === "edit" || mode === "confirm") ? (
          <div data-gate-form className="space-y-3 rounded-lg border border-line bg-canvas p-3.5">
            {mode === "reject" ? (
              <div className="space-y-1.5">
                <label htmlFor={`${uid}-note`} className="block text-[12px] font-medium text-fail">
                  Rejection reason (sent to the agent for replanning)
                </label>
                <input
                  id={`${uid}-note`}
                  type="text"
                  value={note}
                  onChange={(e) => setNote(e.target.value)}
                  autoComplete="off"
                  className="min-h-11 w-full rounded-md border border-control bg-subtle px-3 text-base text-ink-primary"
                />
              </div>
            ) : null}

            {irreversible && mode !== "reject" ? (
              <div className="space-y-1.5">
                <label htmlFor={`${uid}-confirm`} className="block text-[12px] font-medium text-fail">
                  This cannot be undone. Type <span className="font-mono">{confirmPhrase}</span> to continue.
                </label>
                <input
                  id={`${uid}-confirm`}
                  type="text"
                  value={typed}
                  onChange={(e) => setTyped(e.target.value)}
                  autoComplete="off"
                  autoCapitalize="off"
                  spellCheck={false}
                  className="min-h-11 w-full rounded-md border border-control bg-subtle px-3 font-mono text-base text-ink-primary"
                />
              </div>
            ) : null}

            <div className="flex flex-wrap justify-end gap-2">
              <button type="button" onClick={cancel} className={cn(btn, "font-normal", btnQuiet)}>
                Cancel
              </button>
              {mode === "reject" ? (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void onReject(note.trim())}
                  className={cn(btn, "bg-fail text-brand-ink")}
                >
                  Reject and retry
                </button>
              ) : mode === "edit" ? (
                <button
                  type="button"
                  disabled={busy || !parsed.ok || !confirmed}
                  onClick={() => parsed.ok && void onEditApprove(parsed.value, `Edited ${changed.size} field(s).`)}
                  className={cn(btn, "bg-edited text-brand-ink")}
                >
                  Approve edited request
                </button>
              ) : (
                <button
                  type="button"
                  disabled={busy || !confirmed}
                  onClick={() => void onApprove()}
                  className={cn(btn, "bg-pass text-brand-ink")}
                >
                  Confirm and approve
                </button>
              )}
            </div>
          </div>
        ) : null}

        {error ? (
          <p role="alert" className="rounded-lg border border-fail/40 bg-fail-badge p-3 text-[13px] text-fail">
            {error}
          </p>
        ) : null}
      </div>

      {isPending && mode === "idle" ? (
        <footer className="border-t border-line bg-canvas px-4 py-3">
          {!canDecide ? (
            <p className="text-[12px] text-ink-muted">Read-only role. Ask an admin for Approver access to decide.</p>
          ) : (
            <div data-gate-actions className="grid grid-cols-1 gap-2 sm:grid-cols-3">
              <button type="button" disabled={busy} onClick={approve} className={cn(btn, "bg-pass text-brand-ink")}>
                Approve
                {shortcuts ? <kbd className="hidden font-mono text-[10px] lg:inline">Alt+A</kbd> : null}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => enter("edit")}
                className={cn(btn, "border border-edited/40 bg-edited-badge text-edited")}
              >
                Edit payload
                {shortcuts ? <kbd className="hidden font-mono text-[10px] lg:inline">Alt+E</kbd> : null}
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => enter("reject")}
                className={cn(btn, "border border-fail/40 bg-fail-badge text-fail")}
              >
                Reject
                {shortcuts ? <kbd className="hidden font-mono text-[10px] lg:inline">Alt+R</kbd> : null}
              </button>
            </div>
          )}
        </footer>
      ) : null}

      <p role="status" className="sr-only">
        {isPending ? "" : `${toolName}: ${badge.label}`}
      </p>
    </section>
  );
}
