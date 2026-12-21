# @spanrail/mcp

MCP server for [Spanrail UI](../../README.md). It gives coding agents the exact component contracts and a validator, so generated UI code uses real props, theme tokens and accessible patterns.

Everything is read-only and bundled: no network, filesystem or database access at request time.

## Tools

| Tool | Use |
|---|---|
| `list_components` | All components with purpose and when to use or avoid them |
| `get_component` | Props with types and required flags, JSON Schema, callbacks, keyboard and a11y rules, examples, install command |
| `suggest_component` | Plain-language goal to best matches (deterministic keyword scoring, no LLM) |
| `validate_usage` | Check a TSX snippet (max 20,000 chars) against the contracts and a11y rules |
| `get_tokens` | Semantic color tokens per theme with CSS variables and Tailwind utilities |
| `check_contrast` | WCAG ratio for token names or CSS colors, with AA results |

Resources: `spanrail://llms.txt` and `spanrail://components/{name}`.

## Use

Local (stdio), once published to npm:

```bash
claude mcp add spanrail -- npx -y @spanrail/mcp
```

```json
{ "mcpServers": { "spanrail": { "command": "npx", "args": ["-y", "@spanrail/mcp"] } } }
```

Remote (Streamable HTTP, stateless), once the registry app is deployed:

```bash
claude mcp add --transport http spanrail https://spanrail-ui.vercel.app/mcp
```

Set `SPANRAIL_UI_URL` to change the base URL used in links and install snippets.

## Develop

```bash
pnpm --filter @spanrail/mcp test     # builds the bundle, then tests handlers, round trip and stdio
pnpm --filter @spanrail/mcp build
```

The published package bundles the workspace packages (`catalog`, `meta`, `tokens`) and keeps `@modelcontextprotocol/server`, `typescript`, `zod` and `culori` as runtime dependencies.
