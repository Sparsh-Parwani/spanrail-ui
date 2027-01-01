<div align="center">

# Spanrail UI

**Accessible React components for AI governance interfaces, with an MCP server so coding agents can't guess at props.**

[![CI](https://github.com/Sparsh-Parwani/spanrail-ui/actions/workflows/ci.yml/badge.svg)](https://github.com/Sparsh-Parwani/spanrail-ui/actions/workflows/ci.yml)
[![License: MIT](https://img.shields.io/badge/license-MIT-blue.svg)](LICENSE)
[![WCAG 2.2 AA](https://img.shields.io/badge/WCAG-2.2%20AA-2ea44f.svg)](#quality-bar)
[![shadcn registry](https://img.shields.io/badge/shadcn-registry-black.svg)](https://spanrail-ui.vercel.app)

[Live docs](https://spanrail-ui.vercel.app) · [Components](#components) · [Install](#install) · [For coding agents](#for-coding-agents) · [Spanrail Cloud](https://github.com/Sparsh-Parwani/spanrail-cloud)

Designed and built by Sparsh Parwani, full-stack design engineer. [Portfolio](https://sparshparwaniportfolio.vercel.app) · [Case study](https://sparshparwaniportfolio.vercel.app/work/spanrail-ui)

</div>

---

When an AI agent is about to refund money, send an email or change a record, a person has to be able to review it quickly and safely. Spanrail UI is the set of interface pieces for that job: the approval screen, the review queue, the run timeline, the secret-key reveal. They were extracted from [Spanrail Cloud](https://github.com/Sparsh-Parwani/spanrail-cloud), where they run in production.

You install them with the shadcn CLI, so the code lands in your project and you own it.

## Components

| Component | What it does |
|---|---|
| `approval-gate` | Pauses an agent tool call for human review: policy reason, spend and confidence against limits, an editable before/after diff, and typed confirmation for irreversible actions |
| `triage-bar` | Keyboard-first queue toolbar: J/K to move, A/E/R to decide, batch counts, read-only handling |
| `tool-waterfall` | Timeline of a multi-step agent run, with status in words, duration bars, expandable args and results, and nested steps. Has a select mode for master/detail layouts |
| `streaming-form` | A form that fills in as tool-call JSON streams, with zero layout shift and a raw-JSON fallback |
| `citation-inspector` | Numbered inline citations that open the source with the grounded span highlighted |
| `autonomy-slider` | Threshold slider with named zones that screen readers announce |
| `secret-field` | Show-once API key field: masked, reveal, copy, auto-hide, and removed from the DOM after dismiss |
| `optimistic-toast` | `useOptimisticAction` hook with automatic rollback, a reason toast, Retry, and a failure-injection switch for testing |

Every component has a live demo, props table and keyboard map on the [docs site](https://spanrail-ui.vercel.app).

## Install

Add the registry to your `components.json`:

```json
{
  "registries": {
    "@spanrail": "https://spanrail-ui.vercel.app/r/{name}.json"
  }
}
```

Then install the theme and any component:

```bash
npx shadcn@latest add @spanrail/theme-spanrail
npx shadcn@latest add @spanrail/approval-gate
```

There are three themes, `obsidian` (default), `light` and `high-contrast`. Switch them with `data-theme` on `<html>`. Components expect the shadcn `cn` helper at `@/lib/utils`.

## For coding agents

AI coding tools tend to invent props and skip accessibility. This repo gives them something to check against.

**Connect the remote server:**

```bash
# Claude Code
claude mcp add --transport http spanrail https://spanrail-ui.vercel.app/mcp

# or run it locally over stdio
claude mcp add spanrail -- npx -y @spanrail/mcp
```

Cursor and other clients: see [`packages/mcp/README.md`](packages/mcp/README.md).

**Six read-only tools:**

| Tool | Use |
|---|---|
| `list_components` | What exists, and when to use each |
| `get_component` | Exact props schema, keyboard map, examples and install command |
| `suggest_component` | Pick the right component for an intent |
| `validate_usage` | Check TSX an agent wrote and get line, column and a fix |
| `get_tokens` | Design tokens per theme |
| `check_contrast` | WCAG contrast ratio for any token pair |

`validate_usage` parses TSX with the TypeScript compiler API. It reports unknown or invalid props, missing required props and callbacks, `asChild`, hard-coded or palette colors, `outline-none`, unnamed icon buttons and clickable non-interactive elements. Dynamic expressions are skipped rather than guessed.

Rules for agents are also served as plain text at [`/llms.txt`](https://spanrail-ui.vercel.app/llms.txt) and [`/llms-full.txt`](https://spanrail-ui.vercel.app/llms-full.txt).

## How it fits together

Each component has one contract, `<name>.meta.ts`, written with `defineComponentMeta()`. It holds a zod schema of the props, callbacks, keyboard map, contrast pairs, tokens and examples. The docs tables, `llms.txt`, the MCP tools and the validator all read that one file, so they cannot disagree. A compile-time check in each component's test fails `tsc` if the contract and the real props drift apart.

```
apps/registry/     Next.js docs site, registry source, /r/*.json, /llms.txt, /mcp
packages/tokens/   OKLCH tokens, 3 themes, contrast checks, Figma variables source
packages/meta/     defineComponentMeta()
packages/catalog/  all contracts and llms.txt generation
packages/mcp/      @spanrail/mcp: tools, validator, stdio bin
```

## Quality bar

- **Contrast:** 105 declared foreground/background pairs are checked in all three themes (text 4.5:1, UI 3:1). The build fails on any miss.
- **axe in jsdom:** every component in every state it supports.
- **axe in a real browser:** WCAG 2.2 AA tags on the home and component pages in the obsidian theme (the only one the site ships), at desktop and Pixel 7 widths, including open popover, edit form and revealed-secret states.
- **Layout shift:** `streaming-form` is measured with `PerformanceObserver` while a stream replays and must total 0.
- **MCP:** handler tests, an in-memory client/server round trip, the built bundle driven over stdio, and the HTTP route driven by the real client transport.

Automated axe finds only a subset of accessibility problems. Screen-reader and real-device testing are still needed.

## Develop

```bash
pnpm install
pnpm tokens:build        # fails if any color pair drops below WCAG AA
pnpm typecheck && pnpm lint && pnpm test
pnpm --filter registry build
pnpm --filter registry exec playwright install chromium
pnpm --filter registry test:e2e
```

Requires Node 26 and pnpm 12.

## Known limits

- The remote `/mcp` endpoint has a per-instance rate limiter that only blunts bursts. Add a Vercel WAF rate-limit rule for a real ceiling.
- `figma-variables.json` is in Tokens Studio / DTCG shape. Native Figma variable import has not been verified.

## License

[MIT](LICENSE)
