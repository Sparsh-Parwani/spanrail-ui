"use client";

import { useEffect, useRef, useState } from "react";

const LABEL = { idle: "Copy", ok: "Copied", failed: "Failed" };

export function CopyButton({ text }: { text: string }) {
  const [state, setState] = useState<keyof typeof LABEL>("idle");
  const timer = useRef(0);
  useEffect(() => () => clearTimeout(timer.current), []);

  const copy = async () => {
    let next: keyof typeof LABEL = "ok";
    try {
      await navigator.clipboard.writeText(text);
    } catch {
      next = "failed";
    }
    setState(next);
    clearTimeout(timer.current);
    timer.current = window.setTimeout(() => setState("idle"), 2000);
  };

  return (
    <>
      {/* An invisible copy of the longest label holds the width. */}
      <button type="button" onClick={copy} className="btn-secondary inline-grid justify-items-center px-3.5 text-[13px] *:[grid-area:1/1]">
        <span>{LABEL[state]}</span>
        <span aria-hidden="true" className="invisible">
          {LABEL.ok}
        </span>
      </button>
      <span role="status" className="sr-only">
        {state === "ok" ? "Copied" : state === "failed" ? "Copy failed" : ""}
      </span>
    </>
  );
}
