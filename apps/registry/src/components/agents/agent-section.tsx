import type { AgentRun } from "@/lib/agent-run";
import { CheckPanel, FindPanel, FixPanel, ReadPanel } from "./agent-panels";
import { AgentSteps, type Step } from "./agent-steps";

/** A coding agent's run against the MCP server: four real calls, the third of them rejected. Where nothing pins, it opens on the rejection. */
export function AgentSection({ run, children }: { run: AgentRun; children?: React.ReactNode }) {
  const steps: Step[] = [
    { id: "find", title: "Find the component", tool: "suggest_component", result: `${run.find.matches.length} matches`, tone: "brand", panel: <FindPanel {...run.find} /> },
    { id: "read", title: "Read the contract", tool: "get_component", result: `${run.read.props} props`, tone: "brand", panel: <ReadPanel {...run.read} /> },
    { id: "check", title: "Check the draft", tool: "validate_usage", result: `${run.check.errors} errors`, tone: "fail", panel: <CheckPanel {...run.check} /> },
    { id: "fix", title: "Fix, check again", tool: "validate_usage", result: `${run.fix.errors} errors`, tone: "pass", panel: <FixPanel {...run.fix} /> },
  ];
  return (
    <AgentSteps steps={steps} start={2}>
      {children}
    </AgentSteps>
  );
}
