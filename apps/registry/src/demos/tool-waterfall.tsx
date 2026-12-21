"use client";

import { ToolWaterfall } from "@/registry/spanrail/tool-waterfall/tool-waterfall";

export default function ToolWaterfallDemo() {
  return (
    <ToolWaterfall
      defaultExpandedIds={["refund"]}
      steps={[
        { id: "plan", name: "plan_resolution", kind: "llm", status: "ok", startMs: 0, durationMs: 820 },
        { id: "lookup", name: "lookup_order", kind: "retrieval", status: "ok", startMs: 830, durationMs: 240, args: { orderId: "ord_1042" }, result: { total: 48000, status: "delivered" } },
        {
          id: "refund",
          name: "issue_refund",
          kind: "tool",
          status: "pending_approval",
          startMs: 1100,
          durationMs: 1500,
          args: { orderId: "ord_1042", amountCents: 48000 },
          children: [{ id: "policy", name: "spend_policy", kind: "guardrail", status: "error", startMs: 1110, durationMs: 60, error: "Amount exceeds the $250 cap." }],
        },
      ]}
    />
  );
}
