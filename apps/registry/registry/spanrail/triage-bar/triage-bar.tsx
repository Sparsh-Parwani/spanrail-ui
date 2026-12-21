"use client";

import { useEffect, useId, useRef } from "react";
import { cn } from "@/lib/utils";

export type TriageAction = "next" | "prev" | "approve" | "edit" | "reject";

export interface TriageBarProps {
  /** Zero-based index of the focused item in the queue. */
  position: number;
  total: number;
  /** Items ticked for batch actions. Shown as text so the count is not color-only. */
  selectedCount?: number;
  /** False for read-only roles: approve, edit and reject are disabled. */
  canDecide?: boolean;
  /** True while a decision is in flight; decisions are disabled, navigation is not. */
  isSubmitting?: boolean;
  /** Bind bare J/K/A/E/R. Ignored while typing in a field or when a modifier is held. */
  shortcuts?: boolean;
  label?: string;
  className?: string;
  onNext: () => void;
  onPrev: () => void;
  onApprove: () => void;
  onEdit: () => void;
  onReject: () => void;
}

const KEY_ACTION: Record<string, TriageAction> = { j: "next", k: "prev", a: "approve", e: "edit", r: "reject" };

export function isTypingTarget(el: EventTarget | null): boolean {
  if (!(el instanceof HTMLElement)) return false;
  if (el.isContentEditable) return true;
  const tag = el.tagName;
  if (tag === "TEXTAREA" || tag === "SELECT") return true;
  if (tag === "INPUT") {
    const type = (el as HTMLInputElement).type;
    return !["button", "checkbox", "radio", "submit", "reset", "range"].includes(type);
  }
  return false;
}

/**
 * Binds bare J/K/A/E/R on the document. Skips typing targets, open dialogs and any
 * modifier combo, so it never fights with text entry or browser/OS shortcuts.
 */
export function useTriageKeys(
  handlers: Record<TriageAction, () => void>,
  { enabled = true, canDecide = true, isSubmitting = false } = {},
) {
  const ref = useRef(handlers);
  useEffect(() => {
    ref.current = handlers;
  });

  useEffect(() => {
    if (!enabled) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.defaultPrevented || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return;
      if (isTypingTarget(e.target)) return;
      if (e.target instanceof HTMLElement && e.target.closest('[role="dialog"], [role="alertdialog"]')) return;
      const action = KEY_ACTION[e.key.toLowerCase()];
      if (!action) return;
      const decides = action === "approve" || action === "edit" || action === "reject";
      if (decides && (!canDecide || isSubmitting)) return;
      e.preventDefault();
      ref.current[action]();
    };
    document.addEventListener("keydown", onKey);
    return () => document.removeEventListener("keydown", onKey);
  }, [enabled, canDecide, isSubmitting]);
}

const base =
  "inline-flex min-h-11 min-w-11 items-center justify-center gap-2 rounded-md border px-3 text-[13px] font-medium disabled:cursor-not-allowed disabled:opacity-50";

export function TriageBar({
  position,
  total,
  selectedCount = 0,
  canDecide = true,
  isSubmitting = false,
  shortcuts = true,
  label = "Triage queue",
  className,
  onNext,
  onPrev,
  onApprove,
  onEdit,
  onReject,
}: TriageBarProps) {
  const uid = useId();
  const barRef = useRef<HTMLDivElement>(null);
  const decisionsOff = !canDecide || isSubmitting;
  const empty = total === 0;

  useTriageKeys(
    { next: onNext, prev: onPrev, approve: onApprove, edit: onEdit, reject: onReject },
    { enabled: shortcuts && !empty, canDecide, isSubmitting },
  );

  // Roving focus: arrow keys / Home / End move between the toolbar's buttons.
  function onToolbarKey(e: React.KeyboardEvent<HTMLDivElement>) {
    const keys = ["ArrowRight", "ArrowLeft", "Home", "End"];
    if (!keys.includes(e.key)) return;
    const buttons = Array.from(barRef.current?.querySelectorAll<HTMLButtonElement>("button:not(:disabled)") ?? []);
    const i = buttons.indexOf(document.activeElement as HTMLButtonElement);
    if (i < 0 || buttons.length === 0) return;
    e.preventDefault();
    const next =
      e.key === "Home" ? 0 : e.key === "End" ? buttons.length - 1 : (i + (e.key === "ArrowRight" ? 1 : -1) + buttons.length) % buttons.length;
    buttons.forEach((b, n) => (b.tabIndex = n === next ? 0 : -1));
    buttons[next]?.focus();
  }

  const kbd = (k: string) => (shortcuts ? <kbd className="hidden font-mono text-[10px] lg:inline">{k}</kbd> : null);

  return (
    <div
      ref={barRef}
      role="toolbar"
      aria-label={label}
      aria-orientation="horizontal"
      onKeyDown={onToolbarKey}
      className={cn("flex flex-wrap items-center gap-2 rounded-lg border border-line bg-surface p-2 text-ink-primary", className)}
    >
      <button type="button" className={cn(base, "border-line bg-subtle text-ink-secondary")} disabled={empty || position <= 0} onClick={onPrev}>
        Previous {kbd("K")}
      </button>
      <button type="button" className={cn(base, "border-line bg-subtle text-ink-secondary")} disabled={empty || position >= total - 1} onClick={onNext}>
        Next {kbd("J")}
      </button>

      <p id={`${uid}-pos`} role="status" className="px-2 font-mono text-[12px] tabular-nums text-ink-secondary">
        {empty ? "Queue empty" : `${position + 1} of ${total}`}
        {selectedCount > 0 ? ` · ${selectedCount} selected` : ""}
      </p>

      <div className="ml-auto flex flex-wrap gap-2">
        <button type="button" className={cn(base, "border-transparent bg-pass text-brand-ink")} disabled={empty || decisionsOff} onClick={onApprove}>
          {selectedCount > 0 ? `Approve ${selectedCount}` : "Approve"} {kbd("A")}
        </button>
        <button type="button" className={cn(base, "border-edited/40 bg-edited-badge text-edited")} disabled={empty || decisionsOff} onClick={onEdit}>
          Edit {kbd("E")}
        </button>
        <button type="button" className={cn(base, "border-fail/40 bg-fail-badge text-fail")} disabled={empty || decisionsOff} onClick={onReject}>
          {selectedCount > 0 ? `Reject ${selectedCount}` : "Reject"} {kbd("R")}
        </button>
      </div>
    </div>
  );
}
