import { execSync } from "node:child_process";
import { dirname, join } from "node:path";
import { fileURLToPath } from "node:url";
import { Client } from "@modelcontextprotocol/client";
import { StdioClientTransport } from "@modelcontextprotocol/client/stdio";
import { afterAll, beforeAll, describe, expect, it } from "vitest";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
let client: Client;

// Exercises what users actually run: the bundled dist/stdio.js in its own process, so a missing
// bundled dependency or a broken shebang entry fails here instead of after publishing.
beforeAll(async () => {
  execSync("pnpm exec tsup", { cwd: root, stdio: "ignore", env: { ...process.env, NO_DTS: "1" } });
  client = new Client({ name: "stdio-test", version: "0.0.0" });
  await client.connect(new StdioClientTransport({ command: process.execPath, args: [join(root, "dist", "stdio.js")], stderr: "pipe" }));
}, 60_000);
afterAll(async () => client?.close());

describe("built stdio server", () => {
  it("lists tools and answers a validation call", async () => {
    const { tools } = await client.listTools();
    expect(tools).toHaveLength(6);
    const r = await client.callTool({ name: "validate_usage", arguments: { code: `<ApprovalGate toolName="x" className="bg-red-500" />` } });
    const body = JSON.parse((r.content as { text: string }[])[0]!.text);
    expect(body.valid).toBe(false);
    expect(body.issues.map((i: { rule: string }) => i.rule)).toContain("no-palette-color");
  });

  it("keeps stdout clean for the protocol", async () => {
    const r = await client.callTool({ name: "get_component", arguments: { name: "secret-field" } });
    expect(r.isError).toBeFalsy();
  });
});
