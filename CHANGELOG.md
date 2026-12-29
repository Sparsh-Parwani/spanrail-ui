# Changelog

## 0.2.0 (2026-12-29)

### `@spanrail/mcp`
- **Breaking:** `validateUsage` is now async, because it loads the TypeScript compiler on first use. Callers must `await` it.
- Exports `TOOL_INPUTS`, the input names of every tool.

### Security
- `validate_usage`: class scanning is linear-time (a 20k-character run of `a:` no longer blocks for over a second), results are capped at 200 issues, and absurdly nested input returns a tool error.
- `/mcp`: JSON-RPC batches are rejected, and rate limiting keys on `x-real-ip` (IPv6 by /64).
- Site: CSP, HSTS, `nosniff`, `Referrer-Policy` and `Permissions-Policy` headers.
- CI: least-privilege token and actions pinned to commit SHAs. `shadcn` is pinned.

### Site
- New design across the site, in the Spanrail family: a golden gate that opens when you approve the live demo, with threads of light crossing behind it (React Bits Web Threads, site only). The three.js scene is gone.
- The cue sheet is a deck of the eight real components. On wide screens it turns with the scroll, and so do the four steps of a coding agent's run ("Checked before it ships"). Scrolling stays native; phones, short screens and reduced motion get the same content without pinning.
- "Built to be checked, not trusted" draws one mark per thing counted, and every number is computed from the source at build.
- "Bring it in" builds one install command from the components you pick.
- New footer, 404 page and social card. Props tables fit phones.
- Faster: a component page loads only its own demo (about 60 KB less JavaScript), and the home page no longer fetches demo code it does not run.
- Copy buttons show "Copied". The phone menu closes and the section highlight follows when the page changes. A second demo key on the Secret field page can be revealed.
- Removed the theme switcher; the site is obsidian only (the token package still ships three themes).

## 0.1.0

- Initial release: 8 components, 3 themes, registry and MCP server.
