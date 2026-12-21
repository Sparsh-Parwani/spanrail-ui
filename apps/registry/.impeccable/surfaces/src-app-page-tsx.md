---
version: 1
slug: "src-app-page-tsx"
primary_target: "src/app/page.tsx"
related_targets: []
---

# Surface brief: home + docs shell (apps/registry)

Scope: / (Persuade) and the global shell + components/[name] docs template (Read).
Mode: Persuade for the home page; Read for docs pages.
Audience: React devs building agent UIs (first), design-engineering reviewers (second).
Job: copy the install or MCP command within seconds; feel the craft.
Proof: real components running, real validate_usage contract, 105 contrast pairs, 3 themes.
Constraints: Spanrail obsidian/cyan/spark family; token values fixed; GSAP scroll story, no pinning or scroll-jacking; WCAG 2.2 AA; reduced motion; 44px targets.

## Direction contract

THESIS: A human calling the cue is the product. The surface is a stage manager's prompt book run in a blackout, so human-in-the-loop approval reads as the most natural thing in the world. It refuses the dark-docs hero-plus-card-grid default.

OWN-WORLD: Obsidian blackout ground; ruled cue-sheet paper lines in border-whisper; cue numbers in mono; two lights only: spark orange = STANDBY, brand cyan = GO, pass-green only for done. Component language: ruled rows, numbered cues, small lamp indicators, bracketed warning/standby/go states. Recognisable with content removed.

STORY: A visitor sees an agent request waiting on a cue, calls GO themselves on a real ApprovalGate, then sees the same product is eight cues, an installable registry and an MCP server that checks an agent's work. They copy the install or MCP command.

FIRST VIEWPORT: Left, set type: one headline and two lines of copy, the install command and claude mcp add command as copyable rows directly beneath. Right, the live cue sheet: Cue 1 STANDBY with a real ApprovalGate whose Approve is the GO. Primary action (copy install) above the fold on desktop and mobile; no loader, content visible by default.

FORM: Prompt book cue sheet, candidate 6 of the grounded list. seed: cc406ad8f6bf9372.

FINISH: "unreviewed and undocumented is unfinished; this build ends with the finish review, the verdict, DESIGN.md, and every shipping raster carrying its provenance"
