import type { NextConfig } from "next";

const nextConfig: NextConfig = {
  poweredByHeader: false,
  transpilePackages: ["@spanrail/catalog", "@spanrail/mcp", "@spanrail/meta", "@spanrail/tokens"],
  // The TypeScript compiler API (used by validate_usage) is large and must not be bundled.
  serverExternalPackages: ["typescript"],
  experimental: { optimizePackageImports: ["@base-ui/react"] },
};

export default nextConfig;
