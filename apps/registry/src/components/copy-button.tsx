"use client";

import { useState } from "react";

export function CopyButton({ text, label = "Copy" }: { text: string; label?: string }) {
  const [state, setState] = useState<"idle" | "ok" | "failed">("idle");
  return (
    <>
      <button
        type="button"
        onClick={async () => {
          try {
            await navigator.clipboard.writeText(text);
            setState("ok");
          } catch {
            setState("failed");
          }
          setTimeout(() => setState("idle"), 2000);
        }}
        className="inline-flex min-h-11 items-center rounded-full border border-control bg-subtle px-3 text-[13px] text-ink-primary"
      >
        {label}
      </button>
      <span role="status" className="sr-only">
        {state === "ok" ? "Copied" : state === "failed" ? "Copy failed" : ""}
      </span>
    </>
  );
}
