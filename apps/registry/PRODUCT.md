# Product

<!-- impeccable:product-schema 1 -->

## Platform

web

## Users
Primary: React and Next.js developers building AI-agent products, who need human-in-the-loop UI (approval, triage, traces) and use coding agents (Claude Code, Cursor) to write it. First job on the site: copy an install command, or add the MCP server, within seconds.
Secondary: design-engineering reviewers (hiring managers, peers) judging the craft of the library and the site itself.

## Product Purpose
Spanrail UI is an open-source, shadcn-compatible registry of 8 accessible AI-governance React components, plus an MCP server (`/mcp`, `@spanrail/mcp`) that lets coding agents look up exact props and validate their own output. Components were extracted from Spanrail Cloud, a shipped agent-observability and approval app. Success: devs install a component or the MCP server; reviewers see craft.

## Positioning
Not a generic component kit: each component carries a machine-checkable contract (zod meta, compile-time drift test), is axe-tested in three themes, and an MCP `validate_usage` tool rejects invalid props and hard-coded colors. A neighboring kit cannot truthfully claim the validation loop.

## Capabilities and Constraints
- 8 components: approval-gate, triage-bar, tool-waterfall, streaming-form, citation-inspector, autonomy-slider, secret-field, optimistic-toast.
- 3 themes (obsidian default, light, high-contrast), 24 semantic tokens, 105 enforced WCAG contrast pairs. Token values are fixed: obsidian mirrors Spanrail Cloud's globals.css.
- Standards: WCAG 2.2 AA, 44px targets, 16px inputs, visible focus, prefers-reduced-motion, no scroll-jacking, no backdrop blur over WebGL.
- Install is the shadcn CLI against `/r/<name>.json`; agents use `claude mcp add spanrail --transport http <site>/mcp`.
- Demos must be real running components, not screenshots.

## Brand Commitments
Stays in the Spanrail family: obsidian ground with the cyan brand accent and the orange spark accent, the Spanrail Cloud look. The site itself ships the obsidian theme only; the token package and installed components keep all 3 themes working.
