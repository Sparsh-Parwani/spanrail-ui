import type { UsageReport } from "./validate";

export { createServer, TOOL_INPUTS, VERSION } from "./server";
export { MAX_CODE_CHARS } from "./limits";
export type { Issue, UsageReport } from "./validate";
export { listComponents, getComponent, suggestComponent, getTokens, checkContrast, ToolError } from "./tools";

/** Statically checks a TSX snippet. Async because the TypeScript compiler is loaded on first use. */
export async function validateUsage(code: string): Promise<UsageReport> {
  return (await import("./validate")).validateUsage(code);
}
