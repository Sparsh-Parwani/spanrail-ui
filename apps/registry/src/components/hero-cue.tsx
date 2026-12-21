"use client";

import { useState } from "react";
import { ApprovalGate, type ApprovalGateState } from "@/registry/spanrail/approval-gate/approval-gate";
import { Lamp, type LampState } from "@/components/lamp";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const LAMP: Partial<Record<ApprovalGateState, LampState>> = { pending: "standby", approved: "go", edited_approved: "go", rejected: "held" };

/** The first viewport proof: a real ApprovalGate, and the visitor is the one who calls the cue. */
export function HeroCue() {
  const [state, setState] = useState<ApprovalGateState>("pending");
  const [busy, setBusy] = useState(false);
  const [log, setLog] = useState("Agent is waiting on you. Call the cue.");

  const decide = async (next: ApprovalGateState, msg: string) => {
    setBusy(true);
    await wait(450);
    setState(next);
    setBusy(false);
    setLog(msg);
  };

  return (
    <div className="self-center rounded-lg bg-canvas p-4 ring-1 ring-line">
      <div className="flex items-center justify-between gap-3 border-y border-line py-3">
        <span className="font-mono text-[12px] text-ink-secondary">Cue 1 of 8 · approval-gate</span>
        <Lamp state={LAMP[state] ?? "standby"} />
      </div>
      <div className="space-y-3 pt-4">
        <p className="text-[12px] text-ink-secondary">Sample data for the demo. Nothing is sent or executed.</p>
        <ApprovalGate
          toolName="issue_refund"
          agentName="support-agent"
          riskReason="Refund exceeds the $250 policy cap and model confidence is below the 85% minimum."
          proposedPayload={{ orderId: "ord_1042", amountCents: 48000, reason: "damaged" }}
          estimatedImpactCents={48000}
          spendThresholdCents={25000}
          confidenceBps={7400}
          minConfidenceBps={8500}
          irreversible={false}
          state={state}
          isSubmitting={busy}
          onApprove={() => decide("approved", "GO called. Nothing executes in this demo.")}
          onEditApprove={(p) => decide("edited_approved", `GO called with edits: ${JSON.stringify(p)}`)}
          onReject={(n) => decide("rejected", `Held. Note to agent: ${n || "(none)"}`)}
        />
        <div className="flex flex-wrap items-center justify-between gap-2">
          <p role="status" className="text-[13px] text-ink-secondary">
            {log}
          </p>
          {state !== "pending" ? (
            <button
              type="button"
              className="inline-flex min-h-11 items-center rounded-md border border-control bg-subtle px-3 text-[13px] text-ink-primary hover:border-line-hover"
              onClick={() => (setState("pending"), setLog("Agent is waiting on you. Call the cue."))}
            >
              Reset cue
            </button>
          ) : null}
        </div>
      </div>
    </div>
  );
}
