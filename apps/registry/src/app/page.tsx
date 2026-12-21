import Link from "next/link";
import { catalog, installCommand } from "@spanrail/catalog";
import { CodeBlock } from "@/components/code-block";
import { SITE_URL } from "@/lib/site";

const setup = `{
  "registries": {
    "@spanrail": "${SITE_URL}/r/{name}.json"
  }
}`;

export default function HomePage() {
  return (
    <div className="max-w-3xl space-y-8">
      <section className="space-y-3">
        <h1 className="text-2xl font-semibold">Governance components for AI products</h1>
        <p className="text-ink-secondary">
          Eight primitives for human-in-the-loop agent UIs: approval, triage, execution traces, streaming arguments, citations,
          autonomy limits, secrets and optimistic mutations. Installable with the shadcn CLI, tested with axe in three themes, and
          queryable by coding agents through an MCP server that rejects invalid props.
        </p>
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Install</h2>
        <p className="text-[13px] text-ink-secondary">Add the registry to components.json, then install the theme and any component.</p>
        <CodeBlock label="components.json" code={setup} />
        <CodeBlock label="Terminal" code={`npx shadcn@latest add @spanrail/theme-spanrail\n${installCommand("approval-gate")}`} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">For coding agents</h2>
        <p className="text-[13px] text-ink-secondary">
          Point your agent at the MCP server so it looks up real props and validates code before writing it. See{" "}
          <Link href="/llms.txt" className="text-brand-text underline">
            llms.txt
          </Link>{" "}
          for the rules.
        </p>
        <CodeBlock label="Claude Code" code={`claude mcp add spanrail --transport http ${SITE_URL}/mcp`} />
      </section>

      <section className="space-y-3">
        <h2 className="text-lg font-semibold">Components</h2>
        <ul className="grid gap-3 sm:grid-cols-2">
          {catalog.map((c) => (
            <li key={c.name}>
              <Link href={`/components/${c.name}`} className="block h-full rounded-lg border border-line bg-surface p-4 hover:border-line-hover">
                <span className="font-semibold">{c.title}</span>
                <span className="mt-1 block text-[13px] text-ink-secondary">{c.purpose.split(". ")[0]}.</span>
              </Link>
            </li>
          ))}
        </ul>
      </section>
    </div>
  );
}
