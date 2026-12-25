import Link from "next/link";
import { SiteBackground } from "@/components/background/site-background";
import { catalog, installCommand } from "@spanrail/catalog";
import { AgentSection } from "@/components/agents/agent-section";
import { CodeBlock } from "@/components/code-block";
import { GateProvider } from "@/components/hero/gate-context";
import { GoldGate } from "@/components/hero/gold-gate";
import { HeroDemo } from "@/components/hero-demo";
import { InstallPicker } from "@/components/install-picker";
import { PieceCarousel } from "@/components/piece-carousel";
import { ProofBand } from "@/components/proof/proof-band";
import { Sketch } from "@/components/proof/proof-charts";
import { agentRun } from "@/lib/agent-run";
import { installPieces } from "@/lib/install";
import { proofMetrics } from "@/lib/metrics";
import { REPO_URL, SITE_URL } from "@/lib/site";

const setup = `{
  "registries": {
    "@spanrail": "${SITE_URL}/r/{name}.json"
  }
}`;

/** One short line per card. The full purpose stays in the contract, on the component page. */
const LINES: Record<string, string> = {
  "approval-gate": "Stops a risky call until someone decides.",
  "triage-bar": "Clear a review queue from the keyboard.",
  "tool-waterfall": "See every step of an agent run.",
  "streaming-form": "Fields fill in as the agent writes.",
  "citation-inspector": "Check the source behind every claim.",
  "autonomy-slider": "Set how much the agent decides alone.",
  "secret-field": "Shows a new key once.",
  "optimistic-toast": "Instant changes, undone if the server says no.",
};

export default async function HomePage() {
  const cues = catalog.map((c) => ({
    name: c.name,
    title: c.title,
    purpose: LINES[c.name] ?? c.purpose,
    install: installCommand(c.name),
  }));

  return (
    <>
      <SiteBackground />
      <div className="relative z-10 overflow-x-clip">
        <GateProvider>
          <section id="start" aria-labelledby="hero" className="shell relative isolate pt-8 md:pt-14">
            <div className="grid items-center gap-4 sm:gap-6 lg:grid-cols-12">
              <div className="relative isolate min-w-0 lg:col-span-7">
                {/* Shade between the threads and the copy, so the text keeps its contrast wherever a thread passes. */}
                <div aria-hidden="true" className="copy-shade" />
                <h1 id="hero" className="display-h1 max-w-[10.4em] lg:text-[clamp(2.5rem,4.4vw,3.55rem)]">
                  UI for agents that ask first<span className="text-spark">.</span>
                </h1>
                <p className="mt-3 max-w-[36rem] text-[14px] leading-relaxed text-ink-secondary lg:mt-4 lg:text-[16px]">
                  Eight accessible components, one shadcn command.
                </p>
                {/* The narrow gap keeps both on one line at 390px in the fallback font and in the real one, so nothing jumps. */}
                <div className="mt-5 flex flex-wrap gap-x-2 gap-y-3 sm:gap-3">
                  <a href="#cue-sheet" className="btn-primary min-h-[46px] px-6">
                    Browse components
                  </a>
                  <a href="#stage" className="btn-secondary min-h-[46px] px-5">
                    Try the live gate
                  </a>
                </div>
                <div className="mt-4 max-w-md">
                  <CodeBlock wrap label="Install a component" code={installCommand("approval-gate")} />
                </div>
                <p className="mt-2 text-[14px] text-ink-secondary">
                  Using an AI coding agent?{" "}
                  <a href="#agents" className="inline-flex min-h-11 items-center text-brand-text underline">
                    Give it the contracts over MCP
                  </a>
                </p>
              </div>
              <div className="relative min-w-0 lg:col-span-5">
                <div aria-hidden="true" className="threads-still">
                  <div className="threads-pulse" />
                </div>
                <GoldGate className="h-[260px] sm:h-[340px] lg:h-[440px]" />
              </div>
            </div>

            <div id="stage" className="relative mt-6 overflow-hidden rounded-2xl border border-line bg-surface [box-shadow:var(--shadow-stage)] sm:rounded-3xl md:mt-10">
              <div className="flex flex-wrap items-center justify-between gap-x-4 border-b border-line px-4 py-2 md:px-8 md:py-3">
                <p className="flex items-baseline gap-3 text-[14px] font-medium">
                  Approval gate <span className="font-mono text-[12px] font-normal text-ink-secondary">Live</span>
                </p>
                <Link href="/components/approval-gate" className="inline-flex min-h-11 items-center text-[14px] text-brand-text underline">
                  Read the contract
                </Link>
              </div>
              <div role="group" aria-label="Live Approval gate demo" className="min-h-[52rem] min-w-0 p-3 sm:min-h-[44rem] md:min-h-[38rem] md:p-6">
                <HeroDemo />
              </div>
            </div>
          </section>
        </GateProvider>

        <section id="cue-sheet" aria-labelledby="sheet-h" className="shell relative pt-14 md:pt-20">
          <h2 id="sheet-h" className="display-h2">
            The cue sheet
          </h2>
          <p className="mt-3 mb-8 text-ink-secondary">Eight moments an agent needs a human.</p>
          <PieceCarousel pieces={cues} />
        </section>

        <section id="proof" aria-labelledby="proof-h" className="lazy-section shell relative pt-14 [--phone-height:1473px] md:pt-20">
          <h2 id="proof-h" className="display-h2">
            Built to be checked, not trusted
          </h2>
          <p className="mt-3 mb-8 text-ink-secondary">Counted from the source at build time.</p>
          <ProofBand metrics={proofMetrics()} />
        </section>

        <section id="agents" aria-labelledby="agents-h" className="lazy-section shell relative pt-14 [--phone-height:1190px] md:pt-20">
          <h2 id="agents-h" className="display-h2">
            Checked before it ships
          </h2>
          <p className="mt-3 mb-8 text-ink-secondary">Your agent&rsquo;s four calls. Real output.</p>
          <AgentSection run={await agentRun()}>
            <CodeBlock wrap label="Connect Claude Code" code={`claude mcp add --transport http spanrail ${SITE_URL}/mcp`} />
            <p className="mt-1 flex flex-wrap gap-x-5 text-[14px]">
              <a href={`${REPO_URL}/blob/main/packages/mcp/README.md`} className="inline-flex min-h-11 items-center text-brand-text underline">
                Other clients
              </a>
              <Link href="/llms.txt" prefetch={false} className="inline-flex min-h-11 items-center text-brand-text underline">
                Rules for agents
              </Link>
            </p>
          </AgentSection>
        </section>

        <section id="install" aria-labelledby="install-h" className="lazy-section shell relative pt-14 [--phone-height:1369px] md:pt-20">
          <h2 id="install-h" className="display-h2">
            Bring it in
          </h2>
          <p className="mt-3 mb-8 text-ink-secondary">Pick your pieces. The code is yours.</p>
          <InstallPicker
            pieces={installPieces()}
            setup={setup}
            sketches={Object.fromEntries(catalog.map((c) => [c.name, <Sketch key={c.name} name={c.name} className="w-full" />]))}
          />
        </section>
      </div>
    </>
  );
}
