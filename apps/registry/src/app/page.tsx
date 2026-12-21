import Link from "next/link";
import { catalog, installCommand } from "@spanrail/catalog";
import { validateUsage } from "@spanrail/mcp/src";
import { CodeBlock } from "@/components/code-block";
import { Lamp } from "@/components/lamp";
import { HeroScrub } from "@/components/scene/hero-scrub";
import { RailSceneLoader } from "@/components/scene/rail-scene-loader";
import { ShowStory } from "@/components/show-story";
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
  const cues = catalog.map((c) => ({
    name: c.name,
    title: c.title,
    purpose: c.purpose.split(". ")[0]!.replace(/\.$/, "") + ".",
    install: installCommand(c.name),
  }));

  return (
    <>
      <RailSceneLoader />
      <HeroScrub />
      <div className="relative z-10">
        <section id="hero-section" aria-labelledby="hero" className="mx-auto flex min-h-[calc(100dvh-3.5rem)] max-w-7xl flex-col items-center justify-center gap-5 px-4 py-8 text-center">
          <h1 id="hero" className="max-w-[9.4em] text-balance font-display text-[clamp(2.4rem,5.2vw,4.2rem)] font-extrabold uppercase leading-[0.92] tracking-tight">
            Your agent proposes. A human calls the cue.
          </h1>
          <p className="max-w-xl text-base text-ink-secondary sm:text-lg">
            Eight accessible primitives for human-in-the-loop agent UIs, installable with the shadcn CLI. An MCP server lets your coding agent
            look up the real props and rejects code that breaks them.
          </p>
          <div className="w-full max-w-md space-y-3 text-left">
            <CodeBlock wrap label="Install a component" code={installCommand("approval-gate")} />
          </div>
          <p className="text-[14px] text-ink-secondary">
            Using an AI coding agent?{" "}
            <a href="#agents" className="inline-flex min-h-11 items-center text-brand-text underline">
              Give it the contracts over MCP
            </a>
          </p>
          <p className="flex items-center gap-3 font-mono text-[13px] text-ink-secondary">
            <Lamp state="standby" />
            <span>Scroll to call the cue</span>
          </p>
        </section>

        <div className="mx-auto max-w-7xl px-4 pb-10">
          <div className="max-w-md space-y-3 py-5">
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
        </div>
        <ShowStory cues={cues} />

<section id="agents" aria-labelledby="agents-h" className="relative bg-canvas mx-auto grid max-w-7xl scroll-mt-16 gap-10 px-4 pt-24 lg:grid-cols-2 lg:gap-14">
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

      <section id="install" aria-labelledby="install-h" className="relative bg-canvas mx-auto max-w-7xl scroll-mt-16 space-y-6 px-4 pt-24">
        <h2 id="install-h" className="font-display text-5xl font-extrabold uppercase leading-none tracking-tight">
          Bring it in
        </h2>
        <p className="max-w-2xl text-ink-secondary">Add the registry to components.json, then install the theme and any component.</p>
        <div className="grid gap-3 lg:grid-cols-2 [&>*]:min-w-0">
          <CodeBlock label="components.json" code={setup} />
          <CodeBlock label="Terminal" code={`npx shadcn@latest add @spanrail/theme-spanrail\n${installCommand("approval-gate")}`} />
        </div>
      </section>
      </div>
    </>
  );
}
