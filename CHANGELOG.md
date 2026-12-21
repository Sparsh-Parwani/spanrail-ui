# Changelog

## Unreleased

### Security
- `validate_usage`: class scanning is linear-time (a 20k-character run of `a:` no longer blocks for over a second), results are capped at 200 issues, and absurdly nested input returns a tool error.
- `/mcp`: JSON-RPC batches are rejected, and rate limiting keys on `x-real-ip` (IPv6 by /64).
- Site: CSP, HSTS, `nosniff`, `Referrer-Policy` and `Permissions-Policy` headers.
- CI: least-privilege token and actions pinned to commit SHAs. `shadcn` is pinned.

## 0.1.0

- Initial release: 8 components, 3 themes, registry and MCP server.
