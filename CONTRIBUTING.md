# Contributing

Thanks for helping. Spanrail UI is a small, strict codebase: every component has a contract, tests and an accessibility story.

## Setup

```bash
pnpm install
pnpm tokens:build
pnpm --filter registry dev
```

Node 26 and pnpm 12 are required.

## Before you open a PR

```bash
pnpm tokens:build   # fails on any WCAG contrast miss
pnpm typecheck && pnpm lint && pnpm test
pnpm --filter registry build
pnpm --filter registry exec playwright test
```

## Rules

- Colors come from semantic tokens (`bg-surface`, `text-ink-primary`). No hex values, no Tailwind palette colors.
- Base UI uses the `render` prop, never `asChild`.
- Interactive targets are at least 44px, inputs at least 16px, and focus rings are never removed.
- Respect `prefers-reduced-motion`.
- A component change updates its `.meta.ts` contract and its test together. The compile-time test fails when they drift.
- Keep the `/mcp` endpoint read-only and bounded: no network, filesystem or database access at request time.

## Reporting security issues

Please do not open a public issue. Use GitHub's private vulnerability reporting on this repository.
