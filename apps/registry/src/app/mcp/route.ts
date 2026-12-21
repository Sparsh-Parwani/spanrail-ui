import { WebStandardStreamableHTTPServerTransport } from "@modelcontextprotocol/server";
import { createServer } from "@spanrail/mcp/src";
import { SITE_URL } from "@/lib/site";

// Remote MCP endpoint (Streamable HTTP, stateless). Every tool is read-only and pure: it reads
// bundled contracts and tokens, with no network, filesystem or database access at request time.
export const runtime = "nodejs";
export const dynamic = "force-dynamic";

const MAX_BODY_BYTES = 64 * 1024;

// Best-effort per-instance limiter. Serverless instances do not share memory, so this only blunts
// bursts; put a Vercel WAF rate-limit rule in front for a real ceiling.
const WINDOW_MS = 60_000;
const MAX_PER_WINDOW = 60;
const hits = new Map<string, { count: number; reset: number }>();

function limited(ip: string, now = Date.now()): boolean {
  if (hits.size > 5_000) for (const [k, v] of hits) if (v.reset < now) hits.delete(k);
  const h = hits.get(ip);
  if (!h || h.reset < now) {
    hits.set(ip, { count: 1, reset: now + WINDOW_MS });
    return false;
  }
  return ++h.count > MAX_PER_WINDOW;
}

const rpcError = (status: number, code: number, message: string, headers: HeadersInit = {}) =>
  Response.json({ jsonrpc: "2.0", error: { code, message }, id: null }, { status, headers });

export async function POST(req: Request): Promise<Response> {
  const ip = req.headers.get("x-forwarded-for")?.split(",")[0]?.trim() || "unknown";
  if (limited(ip)) return rpcError(429, -32000, "Rate limit exceeded. Try again in a minute.", { "Retry-After": "60" });

  const declared = Number(req.headers.get("content-length") ?? "0");
  if (declared > MAX_BODY_BYTES) return rpcError(413, -32000, "Request body too large.");

  // Read the body ourselves so the cap holds even without a Content-Length header.
  const reader = req.body?.getReader();
  const chunks: Uint8Array[] = [];
  let size = 0;
  if (reader) {
    for (;;) {
      const { done, value } = await reader.read();
      if (done) break;
      size += value.byteLength;
      if (size > MAX_BODY_BYTES) {
        await reader.cancel();
        return rpcError(413, -32000, "Request body too large.");
      }
      chunks.push(value);
    }
  }
  let parsedBody: unknown;
  try {
    parsedBody = JSON.parse(new TextDecoder().decode(Buffer.concat(chunks)));
  } catch {
    return rpcError(400, -32700, "Parse error: body must be JSON.");
  }

  const server = createServer({ baseUrl: SITE_URL });
  const transport = new WebStandardStreamableHTTPServerTransport({ sessionIdGenerator: undefined, enableJsonResponse: true });
  await server.connect(transport);
  return transport.handleRequest(req, { parsedBody });
}

// Stateless server: there is no session or server-initiated stream to open or close.
const methodNotAllowed = () => rpcError(405, -32000, "Method not allowed. POST JSON-RPC to this endpoint.", { Allow: "POST" });
export const GET = methodNotAllowed;
export const DELETE = methodNotAllowed;
