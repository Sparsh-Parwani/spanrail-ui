"use client";

import { useEffect, useRef, useState } from "react";
import { StreamingForm } from "@/registry/spanrail/streaming-form/streaming-form";
import { btn } from "./shared";

const STREAM = '{"orderId":"ord_1042","amountCents":48000,"reason":"damaged","notify":true}';

export default function StreamingFormDemo() {
  const [n, setN] = useState(STREAM.length);
  const [sent, setSent] = useState("");
  const timer = useRef<ReturnType<typeof setInterval> | undefined>(undefined);
  const streaming = n < STREAM.length;
  useEffect(() => () => clearInterval(timer.current), []);
  const replay = () => {
    clearInterval(timer.current);
    setSent("");
    setN(0);
    timer.current = setInterval(() => setN((p) => (p >= STREAM.length ? (clearInterval(timer.current), p) : p + 3)), 60);
  };
  return (
    <div className="space-y-3">
      <button type="button" className={btn} onClick={replay}>
        Replay stream
      </button>
      <StreamingForm
        fields={[
          { name: "orderId", label: "Order ID", type: "string", required: true },
          { name: "amountCents", label: "Amount (cents)", type: "number", required: true, description: "Agent proposed this amount." },
          { name: "reason", label: "Reason", type: "enum", options: ["damaged", "late", "other"] },
          { name: "notify", label: "Notify customer", type: "boolean" },
        ]}
        partialJson={STREAM.slice(0, Math.min(n, STREAM.length))}
        streaming={streaming}
        onSubmit={(v) => setSent(JSON.stringify(v))}
      />
      <p role="status" className="min-h-5 font-mono text-[12px] text-ink-secondary">
        {sent && `Submitted: ${sent}`}
      </p>
    </div>
  );
}
