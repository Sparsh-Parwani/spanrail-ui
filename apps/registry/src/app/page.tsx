import Link from "next/link";
import { catalog, installCommand } from "@spanrail/catalog";
import { validateUsage } from "@spanrail/mcp/src";
import { CodeBlock } from "@/components/code-block";
import { HeroDemo } from "@/components/hero-demo";
import { Lamp } from "@/components/lamp";
import { HeroScrub } from "@/components/scene/hero-scrub";
import { RailSceneLoader } from "@/components/scene/rail-scene-loader";
import { ShowStory } from "@/components/show-story";
import SpotlightCard from "@/components/vendor/react-bits/spotlight-card";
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
        <section id="hero-section" aria-labelledby="hero" className="mx-auto grid min-h-[calc(100dvh-3.5rem)] max-w-7xl items-center gap-8 px-4 py-8 lg:grid-cols-[minmax(0,26rem)_minmax(0,1fr)] lg:gap-10">
          <div id="hero-copy" className="flex min-w-0 flex-col items-center gap-5 text-center md:rounded-[28px] md:bg-canvas md:p-6 md:ring-1 md:ring-line lg:items-start lg:text-left">
            <h1 id="hero" className="max-w-[11em] text-balance font-display text-[clamp(2.2rem,4vw,3.3rem)] font-semibold leading-[0.95] tracking-tight lg:text-[clamp(2rem,3vw,2.7rem)]">
              Your agent proposes. A human calls the cue.
            </h1>
            <p className="max-w-xl text-base text-ink-secondary sm:text-lg lg:text-[15px]">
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
          </div>
          <div id="hero-demo" role="group" aria-label="Live Approval gate demo" className="mx-auto min-h-[56rem] w-full md:min-h-[42rem] lg:min-h-[38rem] min-w-0 max-w-[40rem] rounded-[28px] bg-canvas p-5 ring-1 ring-line">
            <HeroDemo name="approval-gate" />
          </div>
        </section>

        <div className="mx-auto max-w-7xl px-4 pb-10">
          <div className="max-w-md space-y-3 py-5 md:rounded-[28px] md:bg-canvas md:p-6 md:ring-1 md:ring-line">
            <h2 id="sheet-h" className="font-display text-5xl font-semibold leading-none tracking-tight">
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

        <section aria-labelledby="proof-h" className="relative bg-canvas mx-auto max-w-7xl px-4 pt-24">
          <h2 id="proof-h" className="max-w-xl font-display text-4xl font-semibold leading-tight tracking-tight sm:text-5xl">
            Built to be checked, not trusted
          </h2>
          <ul className="mt-8 grid gap-3 md:grid-cols-6">
            <li className="md:col-span-3 md:row-span-2">
              <SpotlightCard spotlightColor="#2ea8d1" className="h-full !p-6 md:!p-8" style={{ "--spotlight-card-surface": "var(--bg-surface-solid)" } as React.CSSProperties}>
                <p className="font-display text-[clamp(4.5rem,12vw,8rem)] font-semibold leading-none tracking-tight text-brand-text">105</p>
                <p className="mt-4 max-w-sm text-lg font-medium">Color pairs measured for contrast at build time.</p>
                <p className="mt-2 max-w-sm text-[14px] text-ink-secondary">
                  Every text and control pairing in the tokens is computed against its background. If one drops below WCAG 2.2 AA, the build fails.
                </p>
              </SpotlightCard>
            </li>
            <li className="md:col-span-3">
              <SpotlightCard spotlightColor="#f2994a" className="h-full !p-6" style={{ "--spotlight-card-surface": "var(--bg-surface-solid)" } as React.CSSProperties}>
                <p className="font-display text-6xl font-semibold leading-none tracking-tight">
                  {catalog.length}
                  <span className="ml-2 text-xl font-medium text-ink-secondary">components</span>
                </p>
                <p className="mt-3 text-[14px] text-ink-secondary">Each one ships its keyboard path, accessible names and a stated list of common mistakes.</p>
              </SpotlightCard>
            </li>
            <li className="md:col-span-3">
              <SpotlightCard spotlightColor="#2ea8d1" className="h-full !p-6" style={{ "--spotlight-card-surface": "var(--bg-surface-solid)" } as React.CSSProperties}>
                <p className="font-display text-6xl font-semibold leading-none tracking-tight">
                  6<span className="ml-2 text-xl font-medium text-ink-secondary">read-only MCP tools</span>
                </p>
                <p className="mt-3 text-[14px] text-ink-secondary">Your coding agent can look up props and validate its own code. None of them can change anything.</p>
              </SpotlightCard>
            </li>
          </ul>
        </section>

<section id="agents" aria-labelledby="agents-h" className="relative bg-canvas mx-auto grid max-w-7xl scroll-mt-16 gap-10 px-4 pt-24 lg:grid-cols-2 lg:gap-14">
        <div className="min-w-0 space-y-4">
          <h2 id="agents-h" className="font-display text-5xl font-semibold leading-none tracking-tight">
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
          <SpotlightCard spotlightColor="#2ea8d1" className="!rounded-2xl !p-0" style={{ "--spotlight-card-surface": "var(--bg-surface-solid)" } as React.CSSProperties}>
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
          </SpotlightCard>
        </div>
      </section>

      <section id="install" aria-labelledby="install-h" className="relative bg-canvas mx-auto max-w-7xl scroll-mt-16 space-y-6 px-4 pt-24">
        <h2 id="install-h" className="font-display text-5xl font-semibold leading-none tracking-tight">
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
