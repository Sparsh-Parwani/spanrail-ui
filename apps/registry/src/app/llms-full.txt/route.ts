import { renderLlmsFull } from "@spanrail/catalog/llms";
import { SITE_URL } from "@/lib/site";

export const dynamic = "force-static";

export function GET() {
  return new Response(renderLlmsFull(SITE_URL), { headers: { "content-type": "text/plain; charset=utf-8" } });
}
