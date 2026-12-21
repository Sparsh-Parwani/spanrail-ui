"use client";

import { useState } from "react";
import { TriageBar } from "@/registry/spanrail/triage-bar/triage-bar";

export default function TriageBarDemo() {
  const [items, setItems] = useState(["ord_1042 refund", "ord_1043 refund", "ord_1044 cancel", "ord_1045 refund", "ord_1046 export"].map((n) => ({ n, s: "pending" })));
  const [i, setI] = useState(0);
  const decide = (s: string) => {
    setItems((a) => a.map((x, k) => (k === i ? { ...x, s } : x)));
    setI((p) => Math.min(items.length - 1, p + 1));
  };
  return (
    <div className="space-y-3">
      <TriageBar
        position={i}
        total={items.length}
        onNext={() => setI((p) => Math.min(items.length - 1, p + 1))}
        onPrev={() => setI((p) => Math.max(0, p - 1))}
        onApprove={() => decide("approved")}
        onEdit={() => decide("edited")}
        onReject={() => decide("rejected")}
      />
      <ul className="divide-y divide-line rounded-lg border border-line bg-surface text-[13px]">
        {items.map((x, k) => (
          <li key={x.n} aria-current={k === i ? "true" : undefined} className={`flex justify-between px-3 py-2.5 ${k === i ? "bg-subtle font-semibold" : ""}`}>
            <span className="font-mono">{x.n}</span>
            <span className="text-ink-secondary">{x.s}</span>
          </li>
        ))}
      </ul>
      <p className="text-[12px] text-ink-secondary">Press J, K, A, E, R. Shortcuts pause while you type in a field.</p>
    </div>
  );
}
