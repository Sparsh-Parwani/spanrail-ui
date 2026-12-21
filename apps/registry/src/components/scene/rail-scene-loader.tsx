"use client";

import dynamic from "next/dynamic";
import { useEffect, useState } from "react";

/** three.js is a separate chunk, never rendered on the server. */
const RailScene = dynamic(() => import("./rail-scene"), { ssr: false });

/** The chunk is not even requested until the main thread is idle, so hydration and LCP never compete with it. */
export function RailSceneLoader() {
  const [ready, setReady] = useState(false);
  useEffect(() => {
    // Same gate the scene applies itself, checked here so those devices never download the chunk.
    const conn = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection;
    const cores = navigator.hardwareConcurrency ?? 4;
    const mem = (navigator as Navigator & { deviceMemory?: number }).deviceMemory ?? 8;
    if (conn?.saveData || cores <= 1 || (cores <= 2 && mem <= 2)) return;
    const hasIdle = "requestIdleCallback" in window;
    const h = hasIdle ? window.requestIdleCallback(() => setReady(true), { timeout: 1200 }) : window.setTimeout(() => setReady(true), 400);
    return () => (hasIdle ? window.cancelIdleCallback(h) : clearTimeout(h));
  }, []);
  return ready ? <RailScene /> : null;
}
