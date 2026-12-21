"use client";

import { useEffect, useRef, useState } from "react";
import { ApprovalGate, type ApprovalGateState } from "@/registry/spanrail/approval-gate/approval-gate";
import { AutonomySlider } from "@/registry/spanrail/autonomy-slider/autonomy-slider";
import { CitationInspector } from "@/registry/spanrail/citation-inspector/citation-inspector";
import { OptimisticToaster, useOptimisticAction } from "@/registry/spanrail/optimistic-toast/optimistic-toast";
import { SecretField } from "@/registry/spanrail/secret-field/secret-field";
import { StreamingForm } from "@/registry/spanrail/streaming-form/streaming-form";
import { ToolWaterfall } from "@/registry/spanrail/tool-waterfall/tool-waterfall";
import { TriageBar } from "@/registry/spanrail/triage-bar/triage-bar";

const wait = (ms: number) => new Promise((r) => setTimeout(r, ms));
const btn = "inline-flex min-h-11 items-center rounded-md border border-control bg-subtle px-3 text-[13px] text-ink-primary";

function ApprovalGateDemo() {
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

function TriageBarDemo() {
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

function ToolWaterfallDemo() {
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

const STREAM = '{"orderId":"ord_1042","amountCents":48000,"reason":"damaged","notify":true}';

function StreamingFormDemo() {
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

const TEXT = "All refunds over $250 need manager approval before processing.";
function CitationDemo() {
  return (
    <CitationInspector
      segments={[
        { text: "Large refunds need sign-off", sourceId: "policy" },
        { text: " and every decision is logged", sourceId: "audit" },
        { text: "." },
      ]}
      sources={[
        { id: "policy", title: "Refund policy v3", url: "https://example.com/refund-policy", text: TEXT, spanStart: 4, spanEnd: 43 },
        { id: "audit", title: "Audit rules", text: "Every approval decision is written to the audit log.", spanStart: 0, spanEnd: 52 },
      ]}
    />
  );
}

function AutonomyDemo() {
  const [v, setV] = useState(45);
  return <AutonomySlider label="Agent autonomy" value={v} onValueChange={setV} />;
}

function SecretDemo() {
  const [key, setKey] = useState<string | null>(null);
  const [created, setCreated] = useState(false);
  const create = () => {
    const bytes = crypto.getRandomValues(new Uint8Array(18));
    setKey("sr_live_" + [...bytes].map((b) => b.toString(36).padStart(2, "0")).join("").slice(0, 28));
    setCreated(true);
  };
  return (
    <div className="space-y-3">
      <button type="button" className={btn} onClick={create}>
        Create demo key
      </button>
      {created ? (
        <SecretField label="New API key" secret={key} prefix="sr_live_" last4={key?.slice(-4) ?? "????"} onDismiss={() => setKey(null)} />
      ) : (
        <p className="text-[13px] text-ink-secondary">Keys are random and exist only in this tab.</p>
      )}
    </div>
  );
}

function OptimisticDemo() {
  const [archived, setArchived] = useState(false);
  const [inject, setInject] = useState(false);
  const { optimistic, run, pending } = useOptimisticAction(archived, (_s: boolean, next: boolean) => next);
  return (
    <div className="space-y-3">
      <OptimisticToaster />
      <label className="flex min-h-11 items-center gap-2 text-[13px]">
        <input type="checkbox" className="size-5" checked={inject} onChange={(e) => setInject(e.target.checked)} />
        Inject server failure
      </label>
      <div className="flex items-center gap-3 rounded-lg border border-line bg-surface p-3">
        <span className="font-mono text-[13px]">trace_9f21</span>
        <span className="text-[13px]" data-testid="optimistic-status">
          {optimistic ? "Archived" : "Active"}
          {pending ? " (saving)" : ""}
        </span>
        <button
          type="button"
          className={`${btn} ml-auto`}
          onClick={() =>
            void run(!optimistic, async (next) => (await wait(800), setArchived(next)), {
              successMessage: optimistic ? "Trace restored" : "Trace archived",
              failureMessage: "Could not update trace",
              failureInjection: inject,
            })
          }
        >
          {optimistic ? "Restore" : "Archive"}
        </button>
      </div>
    </div>
  );
}

const DEMOS: Record<string, () => React.ReactNode> = {
  "approval-gate": () => <ApprovalGateDemo />,
  "triage-bar": () => <TriageBarDemo />,
  "tool-waterfall": () => <ToolWaterfallDemo />,
  "streaming-form": () => <StreamingFormDemo />,
  "citation-inspector": () => <CitationDemo />,
  "autonomy-slider": () => <AutonomyDemo />,
  "secret-field": () => <SecretDemo />,
  "optimistic-toast": () => <OptimisticDemo />,
};

/** Single client entry point so server pages can render a demo by name. */
export function Demo({ name }: { name: string }) {
  const render = DEMOS[name];
  return render ? <>{render()}</> : <p className="text-[13px] text-ink-secondary">No demo for this component.</p>;
}
