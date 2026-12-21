// @vitest-environment node
import { Client } from "@modelcontextprotocol/client";
import { StreamableHTTPClientTransport } from "@modelcontextprotocol/client";
import { describe, expect, it } from "vitest";
import { DELETE, GET, POST } from "./route";

const url = "http://localhost/mcp";
const asFetch = (ip = "198.51.100.1"): typeof fetch => (async (input, init) => {
  const headers = new Headers(init?.headers);
  headers.set("x-forwarded-for", ip);
  return POST(new Request(input as string, { ...init, headers }));
}) as typeof fetch;

describe("/mcp route", () => {
  it("completes initialize, tools/list and a tool call through the real client transport", async () => {
    const client = new Client({ name: "http-test", version: "0.0.0" });
    await client.connect(new StreamableHTTPClientTransport(new URL(url), { fetch: asFetch("198.51.100.10") }));
    const { tools } = await client.listTools();
    expect(tools.map((t) => t.name)).toContain("validate_usage");
    const r = await client.callTool({ name: "get_component", arguments: { name: "streaming-form" } });
    expect(JSON.parse((r.content as { text: string }[])[0]!.text).component).toBe("StreamingForm");
    await client.close();
  });

  it("rejects oversized bodies with 413", async () => {
    const big = JSON.stringify({ jsonrpc: "2.0", id: 1, method: "tools/list", params: { pad: "x".repeat(70_000) } });
    const res = await POST(new Request(url, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "x-forwarded-for": "198.51.100.20" }, body: big }));
    expect(res.status).toBe(413);
  });

  it("rejects non-JSON bodies with 400", async () => {
    const res = await POST(new Request(url, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.30" }, body: "not json" }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe(-32700);
  });

  it("rejects JSON-RPC batches with 400", async () => {
    const batch = JSON.stringify([{ jsonrpc: "2.0", id: 1, method: "tools/list" }]);
    const res = await POST(new Request(url, { method: "POST", headers: { "content-type": "application/json", accept: "application/json, text/event-stream", "x-forwarded-for": "198.51.100.40" }, body: batch }));
    expect(res.status).toBe(400);
    expect((await res.json()).error.code).toBe(-32600);
  });

  it("keys rate limits by x-real-ip and by /64 for IPv6", async () => {
    const send = (h: Record<string, string>) => POST(new Request(url, { method: "POST", headers: { "content-type": "application/json", ...h }, body: "not json" }));
    // Spoofed XFF must not help when x-real-ip is present.
    let last = 0;
    for (let i = 0; i < 61; i++) last = (await send({ "x-real-ip": "203.0.113.7", "x-forwarded-for": `10.0.0.${i % 250}` })).status;
    expect(last).toBe(429);
    // Two addresses in one /64 share a bucket.
    for (let i = 0; i < 60; i++) await send({ "x-real-ip": `2001:db8:1:2::${i + 1}` });
    expect((await send({ "x-real-ip": "2001:db8:1:2:ffff::1" })).status).toBe(429);
  });

  it("answers GET and DELETE with 405 and an Allow header", () => {
    for (const handler of [GET, DELETE]) {
      const res = handler();
      expect(res.status).toBe(405);
      expect(res.headers.get("allow")).toBe("POST");
    }
  });

  it("rate limits a single client after 60 requests per minute", async () => {
    const send = () => POST(new Request(url, { method: "POST", headers: { "content-type": "application/json", "x-forwarded-for": "198.51.100.99" }, body: "not json" }));
    let last = 0;
    for (let i = 0; i < 61; i++) last = (await send()).status;
    expect(last).toBe(429);
    expect((await POST(new Request(url, { method: "POST", headers: { "x-forwarded-for": "198.51.100.98" }, body: "x" }))).status).toBe(400);
  });
});
