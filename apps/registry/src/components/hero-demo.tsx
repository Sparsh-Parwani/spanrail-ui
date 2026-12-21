"use client";

import { useEffect, useState } from "react";
import { ClientDemo } from "@/demos/client-demo";

/** The hero demo mounts once the main thread is idle, so hydrating it never competes with first paint. Its box is reserved by the parent. */
export function HeroDemo({ name }: { name: string }) {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const hasIdle = "requestIdleCallback" in window;
    const h = hasIdle ? window.requestIdleCallback(() => setReady(true), { timeout: 1500 }) : window.setTimeout(() => setReady(true), 300);
    return () => (hasIdle ? window.cancelIdleCallback(h) : clearTimeout(h));
  }, []);
  return ready ? <ClientDemo name={name} /> : <p className="text-[13px] text-ink-secondary">Loading demo…</p>;
}
