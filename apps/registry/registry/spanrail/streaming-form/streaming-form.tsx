"use client";

import { Component, useId, useMemo, useState, type ErrorInfo, type ReactNode } from "react";
import { cn } from "@/lib/utils";

/**
 * Parses JSON that may be cut off mid-stream. Closes open strings and brackets, then trims
 * dangling tokens (`"key":`, `tru`, trailing commas) until the text parses.
 * Returns undefined when nothing usable has arrived yet.
 */
export function parsePartialJson(text: string): unknown {
  let s = text.trimStart();
  if (!s) return undefined;
  for (let i = 0; i < 96 && s.length > 0; i++) {
    try {
      return JSON.parse(close(s));
    } catch {
      s = s.slice(0, -1).trimEnd();
    }
  }
  return undefined;
}

function close(s: string): string {
  const stack: string[] = [];
  let inStr = false;
  let esc = false;
  for (const ch of s) {
    if (inStr) {
      if (esc) esc = false;
      else if (ch === "\\") esc = true;
      else if (ch === '"') inStr = false;
      continue;
    }
    if (ch === '"') inStr = true;
    else if (ch === "{") stack.push("}");
    else if (ch === "[") stack.push("]");
    else if (ch === "}" || ch === "]") stack.pop();
  }
  let out = s;
  if (inStr) {
    if (esc) out = out.slice(0, -1);
    out += '"';
  }
  return out + stack.reverse().join("");
}

export type FieldType = "string" | "number" | "boolean" | "enum";

export interface StreamingField {
  name: string;
  label: string;
  type: FieldType;
  options?: string[];
  required?: boolean;
  description?: string;
}

export interface StreamingFormProps {
  fields: StreamingField[];
  /** Raw tool-argument JSON accumulated so far. Grows while `streaming` is true. */
  partialJson: string;
  streaming: boolean;
  submitLabel?: string;
  className?: string;
  onSubmit: (values: Record<string, unknown>) => void | Promise<void>;
}

interface BoundaryProps {
  raw: string;
  children: ReactNode;
}

/** Shows the raw JSON instead of crashing the tree if a field renderer throws. */
export class FallbackBoundary extends Component<BoundaryProps, { failed: boolean }> {
  state = { failed: false };
  static getDerivedStateFromError() {
    return { failed: true };
  }
  componentDidCatch(error: Error, info: ErrorInfo) {
    console.error("StreamingForm fell back to raw JSON", error, info.componentStack);
  }
  render() {
    return this.state.failed ? <RawJson raw={this.props.raw} reason="The form could not render these arguments." /> : this.props.children;
  }
}

function RawJson({ raw, reason }: { raw: string; reason: string }) {
  return (
    <div className="space-y-2 rounded-lg border border-fail/40 bg-fail-badge p-3">
      <p role="alert" className="text-[13px] text-fail">
        {reason} Showing the raw arguments instead.
      </p>
      <pre tabIndex={0} aria-label="Raw tool arguments" className="max-h-64 overflow-auto rounded bg-canvas p-2 font-mono text-[12px] text-ink-primary">
        {raw}
      </pre>
    </div>
  );
}

const isObject = (v: unknown): v is Record<string, unknown> => typeof v === "object" && v !== null && !Array.isArray(v);
const asText = (v: unknown) => (v === undefined || v === null ? "" : typeof v === "string" ? v : String(v));

export function StreamingForm(props: StreamingFormProps) {
  return (
    <FallbackBoundary raw={props.partialJson}>
      <FormBody {...props} />
    </FallbackBoundary>
  );
}

function FormBody({ fields, partialJson, streaming, submitLabel = "Submit", className, onSubmit }: StreamingFormProps) {
  const uid = useId();
  const [edits, setEdits] = useState<Record<string, string | boolean>>({});
  const [errors, setErrors] = useState<Record<string, string>>({});
  const parsed = useMemo(() => parsePartialJson(partialJson), [partialJson]);
  const streamed = isObject(parsed) ? parsed : {};

  if (!streaming && partialJson.trim() && !isObject(parsed)) {
    return <RawJson raw={partialJson} reason="The tool arguments are not a JSON object." />;
  }

  const valueOf = (f: StreamingField): string | boolean => {
    if (f.name in edits) return edits[f.name]!;
    const v = streamed[f.name];
    return f.type === "boolean" ? v === true : asText(v);
  };
  const received = (f: StreamingField) => f.name in streamed || f.name in edits;

  function submit(e: React.FormEvent) {
    e.preventDefault();
    if (streaming) return;
    const next: Record<string, string> = {};
    const out: Record<string, unknown> = {};
    for (const f of fields) {
      const v = valueOf(f);
      if (f.type === "boolean") {
        out[f.name] = v === true;
        continue;
      }
      const text = String(v).trim();
      if (!text) {
        if (f.required) next[f.name] = `${f.label} is required.`;
        continue;
      }
      if (f.type === "number") {
        const n = Number(text);
        if (!Number.isFinite(n)) next[f.name] = `${f.label} must be a number.`;
        else out[f.name] = n;
      } else if (f.type === "enum" && !f.options?.includes(text)) {
        next[f.name] = `${f.label} must be one of: ${f.options?.join(", ")}.`;
      } else out[f.name] = text;
    }
    setErrors(next);
    if (Object.keys(next).length === 0) void onSubmit(out);
  }

  const control = "min-h-11 w-full rounded-md border border-control bg-canvas px-3 text-base text-ink-primary read-only:text-ink-secondary";

  return (
    <form onSubmit={submit} noValidate aria-busy={streaming} className={cn("space-y-3 rounded-lg border border-line bg-surface p-4", className)}>
      <p role="status" className="min-h-5 text-[12px] text-ink-secondary">
        {streaming ? "Receiving arguments from the agent\u2026" : "Review the arguments, then submit."}
      </p>

      {fields.map((f) => {
        const id = `${uid}-${f.name}`;
        const v = valueOf(f);
        const waiting = streaming && !received(f);
        const err = errors[f.name];
        const common = {
          id,
          name: f.name,
          "aria-invalid": err ? true : undefined,
          "aria-describedby": `${id}-help`,
          "aria-required": f.required || undefined,
          readOnly: streaming,
        } as const;
        const set = (val: string | boolean) => !streaming && setEdits((p) => ({ ...p, [f.name]: val }));
        return (
          // Every field is present from the first frame with a reserved help line, so
          // incoming tokens only change values, never the layout.
          <div key={f.name} className="space-y-1">
            <label htmlFor={id} className="block text-[13px] font-medium text-ink-primary">
              {f.label}
              {f.required ? <span className="text-ink-secondary"> (required)</span> : null}
            </label>
            {f.type === "enum" ? (
              <select
                {...common}
                disabled={streaming}
                value={String(v)}
                onChange={(e) => set(e.target.value)}
                className={control}
              >
                <option value="">{waiting ? "Waiting for agent\u2026" : "Select\u2026"}</option>
                {f.options?.map((o) => (
                  <option key={o} value={o}>
                    {o}
                  </option>
                ))}
              </select>
            ) : f.type === "boolean" ? (
              <div className="flex min-h-11 items-center">
                <input
                  {...common}
                  type="checkbox"
                  disabled={streaming}
                  checked={v === true}
                  onChange={(e) => set(e.target.checked)}
                  className="size-6"
                />
              </div>
            ) : (
              <input
                {...common}
                type="text"
                inputMode={f.type === "number" ? "decimal" : undefined}
                autoComplete="off"
                value={String(v)}
                placeholder={waiting ? "Waiting for agent\u2026" : ""}
                onChange={(e) => set(e.target.value)}
                className={control}
              />
            )}
            <p id={`${id}-help`} role={err ? "alert" : undefined} className={cn("min-h-4 text-[12px]", err ? "text-fail" : "text-ink-secondary")}>
              {err ?? f.description ?? "\u00a0"}
            </p>
          </div>
        );
      })}

      <button
        type="submit"
        disabled={streaming}
        className="inline-flex min-h-11 items-center rounded-md bg-brand px-4 text-[13px] font-semibold text-brand-ink disabled:cursor-not-allowed disabled:opacity-50"
      >
        {submitLabel}
      </button>
    </form>
  );
}
