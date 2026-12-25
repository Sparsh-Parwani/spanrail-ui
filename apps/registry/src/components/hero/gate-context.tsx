"use client";

import { createContext, useContext, useState } from "react";
import type { ApprovalGateState } from "@/registry/spanrail/approval-gate/approval-gate";

/** What the hero's gate object shows: the decision made in the live Approval gate demo. */
export type GatePhase = "waiting" | "open" | "held";

const PHASE: Partial<Record<ApprovalGateState, GatePhase>> = { approved: "open", edited_approved: "open", rejected: "held" };

const GateContext = createContext<{ phase: GatePhase; report: (state: ApprovalGateState) => void }>({ phase: "waiting", report: () => {} });

export const useGate = () => useContext(GateContext);

export function GateProvider({ children }: { children: React.ReactNode }) {
  const [phase, setPhase] = useState<GatePhase>("waiting");
  return <GateContext value={{ phase, report: (state) => setPhase(PHASE[state] ?? "waiting") }}>{children}</GateContext>;
}
