# Changelog

## Unreleased

### Security
- `validate_usage`: class scanning is linear-time (a 20k-character run of `a:` no longer blocks for over a second), results are capped at 200 issues, and absurdly nested input returns a tool error.
- `/mcp`: JSON-RPC batches are rejected, and rate limiting keys on `x-real-ip` (IPv6 by /64).
- Site: CSP, HSTS, `nosniff`, `Referrer-Policy` and `Permissions-Policy` headers.
- CI: least-privilege token and actions pinned to commit SHAs. `shadcn` is pinned.

### Site
- Home page rebuilt as a scroll story: a fixed WebGL scene (three.js) flies a camera down a rail through an entry ring and eight gates, and each gate frames its component's live demo. Native scrolling, no scroll hijacking.
- Phones, short screens and reduced motion get a plain cue list; the scene loads after idle, pauses when hidden and lowers its own quality on slow frames.
- Removed the theme switcher; the site is obsidian only (the token package still ships three themes).
- `@spanrail/mcp`: `validateUsage` is now async (it loads the TypeScript compiler lazily). Callers must `await` it.

## 0.1.0

- Initial release: 8 components, 3 themes, registry and MCP server.
