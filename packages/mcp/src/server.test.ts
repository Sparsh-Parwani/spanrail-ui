import { Client, InMemoryTransport } from "@modelcontextprotocol/client";
import { afterAll, beforeAll, describe, expect, it } from "vitest";
import { catalog } from "@spanrail/catalog";
import { createServer, TOOL_INPUTS } from "./server";

let client: Client;
const text = (r: unknown) => ((r as { content: { text: string }[] }).content[0]?.text ?? "");
const call = async (name: string, args: Record<string, unknown> = {}) => {
  const r = await client.callTool({ name, arguments: args });
  return { isError: Boolean(r.isError), text: text(r), json: () => JSON.parse(text(r)) };
};

beforeAll(async () => {
  const server = createServer({ baseUrl: "https://example.test" });
  const [c, s] = InMemoryTransport.createLinkedPair();
  await server.connect(s);
  client = new Client({ name: "test", version: "0.0.0" });
  await client.connect(c);
});
afterAll(async () => client.close());

describe("MCP round trip (in-memory)", () => {
  it("advertises the six tools as read-only", async () => {
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name).sort()).toEqual(["check_contrast", "get_component", "get_tokens", "list_components", "suggest_component", "validate_usage"]);
    expect(Object.fromEntries(tools.map((t) => [t.name, Object.keys(t.inputSchema.properties ?? {})]))).toEqual(TOOL_INPUTS);
    for (const t of tools) expect(t.annotations?.readOnlyHint, t.name).toBe(true);
  });

  it("list_components returns all eight", async () => {
    const r = await call("list_components");
    expect(r.json()).toHaveLength(8);
  });

  it("get_component returns exact props and install command", async () => {
    const r = await call("get_component", { name: "ApprovalGate" });
    const j = r.json();
    expect(j.install).toBe("npx shadcn@latest add @spanrail/approval-gate");
    expect(j.props.find((p: { name: string }) => p.name === "toolName")).toMatchObject({ required: true, type: "string" });
    expect(j.propsJsonSchema.properties.state.enum).toContain("pending");
  });

  it("get_component errors with a suggestion on a typo", async () => {
    const r = await call("get_component", { name: "aproval-gate" });
    expect(r.isError).toBe(true);
    expect(r.text).toContain("approval-gate");
  });

  it("suggest_component maps intent to the right component", async () => {
    const top = async (intent: string) => (await call("suggest_component", { intent })).json().matches[0]?.name;
    expect(await top("let a human approve a risky agent action before it runs")).toBe("approval-gate");
    expect(await top("show a newly created API key once")).toBe("secret-field");
    expect(await top("timeline of what the agent did with latency")).toBe("tool-waterfall");
    expect(await top("optimistic update that rolls back with a toast")).toBe("optimistic-toast");
    expect(await top("cite sources for the model answer")).toBe("citation-inspector");
  });

  it("suggest_component admits when nothing matches", async () => {
    const r = (await call("suggest_component", { intent: "zzzz qqqq" })).json();
    expect(r.matches).toEqual([]);
  });

  it("validate_usage finds real problems and passes good code", async () => {
    const bad = (await call("validate_usage", { code: `<ApprovalGate toolName="x" state="nope" className="bg-red-500" />` })).json();
    expect(bad.valid).toBe(false);
    expect(bad.issues.map((i: { rule: string }) => i.rule)).toEqual(expect.arrayContaining(["invalid-prop", "missing-prop", "no-palette-color"]));
    const good = (await call("validate_usage", { code: catalog[0]!.examples.valid[0]!.code })).json();
    expect(good.valid).toBe(true);
  });

  it("validate_usage rejects oversized input at the schema", async () => {
    const r = await client.callTool({ name: "validate_usage", arguments: { code: "x".repeat(20_001) } });
    expect(r.isError).toBe(true);
  });

  it("get_tokens returns themed tokens with tailwind names", async () => {
    const j = (await call("get_tokens", { theme: "light" })).json();
    expect(j.theme).toBe("light");
    expect(j.tokens.find((t: { name: string }) => t.name === "status-pass")).toMatchObject({ tailwindColor: "pass", cssVar: "--status-pass" });
  });

  it("check_contrast works for tokens, raw colors, and reports failures", async () => {
    const ok = (await call("check_contrast", { fg: "ink-primary", bg: "bg-canvas" })).json();
    expect(ok.passes.normalText).toBe(true);
    const raw = (await call("check_contrast", { fg: "#000000", bg: "#ffffff" })).json();
    expect(raw.ratio).toBe(21);
    const low = (await call("check_contrast", { fg: "#777777", bg: "#888888" })).json();
    expect(low.passes.normalText).toBe(false);
    const bad = await call("check_contrast", { fg: "not-a-color", bg: "bg-canvas" });
    expect(bad.isError).toBe(true);
  });

  it("serves llms.txt and component contracts as resources", async () => {
    const { resources } = await client.listResources();
    expect(resources.map((r) => r.uri)).toContain("spanrail://llms.txt");
    const llms = await client.readResource({ uri: "spanrail://llms.txt" });
    expect((llms.contents[0] as { text: string }).text).toContain("https://example.test/components/approval-gate");
    const comp = await client.readResource({ uri: "spanrail://components/triage-bar" });
    expect(JSON.parse((comp.contents[0] as { text: string }).text).component).toBe("TriageBar");
  });
});
