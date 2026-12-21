"use client";

import { useState } from "react";
import { ApprovalGate, type ApprovalGateState } from "@/registry/spanrail/approval-gate/approval-gate";
import { wait, btn } from "./shared";

export default function ApprovalGateDemo() {
  const [state, setState] = useState<ApprovalGateState>("pending");
  const [irreversible, setIrreversible] = useState(true);
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState("No decision yet.");
  const decide = async (next: ApprovalGateState, msg: string) => {
    setBusy(true);
    await wait(500);
    setState(next);
    setBusy(false);
    setLog(msg);
  };
  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center gap-3">
        <label className="flex min-h-11 items-center gap-2 text-[13px]">
          <input type="checkbox" className="size-5" checked={irreversible} onChange={(e) => setIrreversible(e.target.checked)} />
          Irreversible
        </label>
        <button type="button" className={btn} onClick={() => (setState("pending"), setLog("No decision yet."))}>
          Reset demo
        </button>
      </div>
      <ApprovalGate
        toolName="issue_refund"
        agentName="support-agent"
        riskReason="Refund exceeds the $250 policy cap and model confidence is below the 85% minimum."
        proposedPayload={{ orderId: "ord_1042", amountCents: 48000, reason: "damaged" }}
        estimatedImpactCents={48000}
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
      <p role="status" className="text-[12px] text-ink-secondary">
        {log}
      </p>
    </div>
  );
}
