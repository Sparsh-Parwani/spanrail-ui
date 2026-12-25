"use client";

import { useState } from "react";
import { ApprovalGate, type ApprovalGateState } from "@/registry/spanrail/approval-gate/approval-gate";
import { wait, btn } from "./shared";

/** `compact` is the short case: a reversible refund stopped only for low confidence, with no demo controls until it is decided. */
export default function ApprovalGateDemo({ onState, compact = false }: { onState?: (state: ApprovalGateState) => void; compact?: boolean }) {
  const [state, setState] = useState<ApprovalGateState>("pending");
  const update = (next: ApprovalGateState) => {
    setState(next);
    onState?.(next);
  };
  const [irreversible, setIrreversible] = useState(!compact);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState("No decision yet.");
  const decide = async (next: ApprovalGateState, msg: string) => {
    setBusy(true);
    await wait(500);
    update(next);
    setBusy(false);
    setLog(msg);
  };
  return (
    <div className="flex flex-col items-stretch gap-3">
      {compact ? null : (
        <div className="flex flex-wrap items-center gap-3">
          <label className="flex min-h-11 items-center gap-2 text-[13px]">
            <input type="checkbox" className="size-5" checked={irreversible} onChange={(e) => setIrreversible(e.target.checked)} />
            Irreversible
          </label>
          <button type="button" className={btn} onClick={() => (update("pending"), setLog("No decision yet."))}>
            Reset demo
          </button>
        </div>
      )}
      <ApprovalGate
        toolName="issue_refund"
        agentName="support-agent"
        riskReason={compact ? "Model confidence is below the 85% minimum." : "Refund exceeds the $250 policy cap and model confidence is below the 85% minimum."}
        proposedPayload={compact ? { orderId: "ord_1043", amountCents: 12000 } : { orderId: "ord_1042", amountCents: 48000, reason: "damaged" }}
        estimatedImpactCents={compact ? 12000 : 48000}
        spendThresholdCents={25000}
        confidenceBps={7400}
        minConfidenceBps={8500}
        irreversible={irreversible}
        state={state}
        isSubmitting={busy}
        onApprove={() => decide("approved", "Approved. No execution happens in this demo.")}
        onEditApprove={(p) => decide("edited_approved", `Approved with edits: ${JSON.stringify(p)}`)}
        onReject={(n) => decide("rejected", `Rejected. Note to agent: ${n || "(none)"}`)}
      />
      {compact && state !== "pending" ? (
        <button type="button" className={`${btn} self-start`} onClick={() => (update("pending"), setLog(""))}>
          Reset demo
        </button>
      ) : null}
      <p role="status" className={`text-[12px] text-ink-secondary ${compact ? "sr-only" : ""}`}>
        {log}
      </p>
    </div>
  );
}
