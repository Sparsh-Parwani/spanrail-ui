import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ["@spanrail/catalog", "@spanrail/mcp", "@spanrail/meta", "@spanrail/tokens"],
  // The TypeScript compiler API (used by validate_usage) is large and must not be bundled.
  serverExternalPackages: ["typescript"],
  experimental: { optimizePackageImports: ["@base-ui/react"] },
  async headers() {
    // Pages are static, so the CSP cannot carry a per-request nonce. The theme-init script and Next's flight
    // payload are inline, hence 'unsafe-inline' for scripts; everything else is locked down and there is no eval.
    const csp = [
      "default-src 'self'",
      "script-src 'self' 'unsafe-inline'",
      "style-src 'self' 'unsafe-inline'",
      "img-src 'self' data:",
      "font-src 'self'",
      "connect-src 'self'",
      "object-src 'none'",
      "base-uri 'none'",
      "form-action 'self'",
      "frame-ancestors 'none'",
    ].join("; ");
    return [
      {
        source: "/:path*",
        headers: [
          { key: "Content-Security-Policy", value: csp },
          { key: "X-Content-Type-Options", value: "nosniff" },
          { key: "Referrer-Policy", value: "strict-origin-when-cross-origin" },
          { key: "Permissions-Policy", value: "camera=(), microphone=(), geolocation=(), payment=()" },
          { key: "Strict-Transport-Security", value: "max-age=63072000; includeSubDomains" },
        ],
      },
    ];
  },
};

export default nextConfig;
