"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";
import { useGate } from "@/components/hero/gate-context";

const loading = () => <p className="text-[13px] text-ink-secondary">Loading demo…</p>;
const ApprovalGateDemo = dynamic(() => import("@/demos/approval-gate"), { loading, ssr: false });

/** The hero demo mounts once the main thread is idle, so hydrating it never competes with first paint. Its box is reserved by the parent. */
export function HeroDemo() {
  const { report } = useGate();
  const [ready, setReady] = useState(false);
  useEffect(() => {
    const hasIdle = "requestIdleCallback" in window;
    const h = hasIdle ? window.requestIdleCallback(() => setReady(true), { timeout: 1500 }) : window.setTimeout(() => setReady(true), 300);
    return () => (hasIdle ? window.cancelIdleCallback(h) : clearTimeout(h));
  }, []);
  return ready ? <ApprovalGateDemo onState={report} /> : loading();
}
