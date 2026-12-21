import Link from "next/link";
import { catalog, installCommand } from "@spanrail/catalog";
import { validateUsage } from "@spanrail/mcp/src";
import { CodeBlock } from "@/components/code-block";
import { CueRunner } from "@/components/cue-runner";
import { HeroCue } from "@/components/hero-cue";
import { Lamp } from "@/components/lamp";
import { SITE_URL } from "@/lib/site";

const setup = `{
  "registries": {
    "@spanrail": "${SITE_URL}/r/{name}.json"
  }
}`;

// A deliberately bad snippet, checked by the same function the MCP server runs. Output is computed at build time.
const badSnippet = `<ApprovalGate
  toolName="issue_refund"
  className="bg-red-500 outline-none"
/>`;


const facts = [
  { n: String(catalog.length), label: "components" },
  { n: "3", label: "themes" },
  { n: "105", label: "contrast pairs enforced at build" },
  { n: "6", label: "read-only MCP tools" },
];

export default async function HomePage() {
  const report = await validateUsage(badSnippet);
  const reportText = [
    `valid: ${report.valid}   errors: ${report.errors}`,
    ...report.issues.slice(0, 6).map((i) => `${i.line}:${i.column}  ${i.rule}  ${i.message}`),
  ].join("\n");

  return (
    <>
      <section aria-labelledby="hero" className="mx-auto grid max-w-7xl gap-10 px-4 pb-16 pt-12 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pt-20">
        <div className="min-w-0 space-y-8">
          <div className="space-y-5">
            <p className="font-mono text-[13px] text-ink-secondary">Governance components for AI products</p>
            <h1 id="hero" className="font-display text-[clamp(3.25rem,9vw,7rem)] font-extrabold uppercase leading-[0.88] tracking-tight">
              Your agent proposes. A human calls the cue.
            </h1>
            <p className="max-w-xl text-lg text-ink-secondary">
              Eight accessible primitives for human-in-the-loop agent UIs, installable with the shadcn CLI. An MCP server lets your coding
              agent look up the real props and rejects code that breaks them.
            </p>
          </div>
          <div className="max-w-xl space-y-3">
            <CodeBlock label="Install a component" code={installCommand("approval-gate")} />
            <CodeBlock label="Give your agent the contracts" code={`claude mcp add spanrail --transport http ${SITE_URL}/mcp`} />
          </div>
        </div>
        <HeroCue />
      </section>

      <section aria-label="At a glance" className="border-y border-line">
        <dl className="mx-auto grid max-w-7xl grid-cols-2 lg:grid-cols-4">
          {facts.map((f) => (
            <div key={f.label} className="border-line px-4 py-6 [&:nth-child(n+3)]:border-t lg:[&:nth-child(n+3)]:border-t-0 lg:[&:not(:first-child)]:border-l [&:nth-child(even)]:border-l">
              <dt className="order-2 text-[13px] text-ink-secondary">{f.label}</dt>
              <dd className="font-display text-5xl font-extrabold leading-none">{f.n}</dd>
            </div>
          ))}
        </dl>
      </section>

      <section id="cue-sheet" aria-labelledby="sheet-h" className="mx-auto max-w-7xl scroll-mt-16 px-4 pt-20">
        <div className="mb-8 max-w-2xl space-y-3">
          <h2 id="sheet-h" className="font-display text-5xl font-extrabold uppercase leading-none tracking-tight">
            The cue sheet
          </h2>
          <p className="text-ink-secondary">
            Eight cues, one per component. Each one is the moment a human has to be in the loop, built so it is fast to use, impossible to
            misread, and checked in all three themes.
          </p>
        </div>
        <CueRunner>
          <ol>
            {catalog.map((c, i) => (
              <li key={c.name} data-cue className="cue-row relative grid grid-cols-[2.5rem_1fr] items-start gap-x-4 gap-y-2 py-5 sm:grid-cols-[3.5rem_1fr_auto]">
                <span className="font-display text-4xl font-extrabold leading-none text-ink-muted">{String(i + 1).padStart(2, "0")}</span>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-xl font-semibold">
                    <Link href={`/components/${c.name}`} className="cue-link hover:text-brand-text">
                      {c.title}
                    </Link>
                  </h3>
                  <p className="max-w-2xl text-[14px] text-ink-secondary">{c.purpose.split(". ")[0]!.replace(/\.$/, "")}.</p>
                  <code className="block truncate font-mono text-[12px] text-ink-muted">{installCommand(c.name)}</code>
                </div>
                <Lamp state="go" className="col-start-2 sm:col-start-3 sm:row-start-1" />
              </li>
            ))}
          </ol>
        </CueRunner>
      </section>

      <section id="agents" aria-labelledby="agents-h" className="mx-auto grid max-w-7xl scroll-mt-16 gap-10 px-4 pt-24 lg:grid-cols-2 lg:gap-14">
        <div className="min-w-0 space-y-4">
          <h2 id="agents-h" className="font-display text-5xl font-extrabold uppercase leading-none tracking-tight">
            Checked before it ships
          </h2>
          <p className="text-ink-secondary">
            The MCP server is the stage manager for your coding agent. It looks up exact props, then runs{" "}
            <code className="font-mono text-[13px]">validate_usage</code> over what the agent wrote: unknown props, missing callbacks,
            hard-coded colors, <code className="font-mono text-[13px]">asChild</code>, icon-only buttons with no name.
          </p>
          <p className="text-[14px] text-ink-secondary">
            The output on the right is the real result for that snippet, computed when this page was built. Rules for agents live in{" "}
            <Link href="/llms.txt" className="text-brand-text underline">
              llms.txt
            </Link>
            .
          </p>
        </div>
        <div className="min-w-0 space-y-3">
          <CodeBlock label="Snippet an agent wrote" code={badSnippet} />
          <CodeBlock label="validate_usage result" code={reportText} />
        </div>
      </section>

      <section id="install" aria-labelledby="install-h" className="mx-auto max-w-7xl scroll-mt-16 space-y-6 px-4 pt-24">
        <h2 id="install-h" className="font-display text-5xl font-extrabold uppercase leading-none tracking-tight">
          Bring it in
        </h2>
        <p className="max-w-2xl text-ink-secondary">Add the registry to components.json, then install the theme and any component.</p>
        <div className="grid gap-3 lg:grid-cols-2 [&>*]:min-w-0">
          <CodeBlock label="components.json" code={setup} />
          <CodeBlock label="Terminal" code={`npx shadcn@latest add @spanrail/theme-spanrail\n${installCommand("approval-gate")}`} />
        </div>
      </section>
    </>
  );
}
