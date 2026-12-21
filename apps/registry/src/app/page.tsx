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


export default async function HomePage() {
  const report = await validateUsage(badSnippet);
  const reportText = `valid: ${report.valid}   errors: ${report.errors}`;

  return (
    <>
      <section aria-labelledby="hero" className="mx-auto grid max-w-7xl gap-8 px-4 pb-16 pt-6 sm:pt-12 lg:grid-cols-[1.05fr_1fr] lg:gap-14 lg:pt-20">
        <div className="min-w-0 space-y-8">
          <div className="space-y-4 sm:space-y-5">
            <h1 id="hero" className="font-display text-[clamp(2.6rem,9vw,6rem)] font-extrabold uppercase leading-[0.88] tracking-tight">
              Your agent proposes. A human calls the cue.
            </h1>
            <p className="max-w-xl text-base text-ink-secondary sm:text-lg">
              Eight accessible primitives for human-in-the-loop agent UIs, installable with the shadcn CLI. An MCP server lets your coding
              agent look up the real props and rejects code that breaks them.
            </p>
          </div>
          <div className="max-w-xl space-y-3">
            <CodeBlock wrap label="Install a component" code={installCommand("approval-gate")} />
            <CodeBlock wrap label="Give your agent the contracts" code={`claude mcp add spanrail --transport http ${SITE_URL}/mcp`} />
          </div>
        </div>
        <HeroCue />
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
          <p className="font-mono text-[13px] text-ink-secondary">
            {catalog.length} cues · 3 themes · 105 contrast pairs checked at build · 6 read-only MCP tools
          </p>
        </div>
        <CueRunner>
          <ol>
            {catalog.map((c, i) => (
              <li key={c.name} data-cue className="cue-row relative grid grid-cols-[2.5rem_1fr] items-start gap-x-4 gap-y-2 py-5 sm:grid-cols-[3.5rem_1fr_auto]">
                <span data-rule aria-hidden="true" className="pointer-events-none absolute inset-x-0 -top-px h-px origin-left bg-brand" />
                <span className="font-mono text-2xl font-semibold leading-none text-ink-muted">{String(i + 1).padStart(2, "0")}</span>
                <div className="min-w-0 space-y-1">
                  <h3 className="text-xl font-semibold">
                    <Link href={`/components/${c.name}`} className="cue-link hover:text-brand-text">
                      {c.title}
                    </Link>
                  </h3>
                  <p className="max-w-2xl text-[14px] text-ink-secondary">{c.purpose.split(". ")[0]!.replace(/\.$/, "")}.</p>
                  <code className="block [overflow-wrap:anywhere] font-mono text-[12px] text-ink-muted">{installCommand(c.name)}</code>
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
          <div className="rounded-lg border border-line bg-canvas">
            <p className="border-b border-line px-3 py-2 text-[12px] text-ink-secondary">validate_usage result</p>
            <p className="px-3 pt-3 font-mono text-[12.5px]">{reportText}</p>
            <ol aria-label="Issues found" className="p-3 font-mono text-[12.5px]">
              {report.issues.slice(0, 6).map((i, n) => (
                <li key={n} className="cue-row grid grid-cols-[2rem_1fr] gap-x-2 py-2">
                  <span className="text-ink-muted">{String(n + 1).padStart(2, "0")}</span>
                  <span className="min-w-0 break-words">
                    <span className="text-fail">[ {i.severity.toUpperCase()} ]</span> {i.rule} <span className="text-ink-muted">{i.line}:{i.column}</span>
                    <span className="block text-ink-secondary">{i.message}</span>
                  </span>
                </li>
              ))}
            </ol>
          </div>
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
