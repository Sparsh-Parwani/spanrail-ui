import { defineConfig } from "tsup";

// Workspace packages (catalog, meta, tokens and the component contracts they import) are bundled so
// the published package is self-contained. Runtime libraries stay external dependencies.
export default defineConfig({
  entry: { index: "src/index.ts", stdio: "src/stdio.ts" },
  format: ["esm"],
  target: "node20",
  platform: "node",
  // Tests build the bundle without type declarations (NO_DTS) to stay fast.
  dts: process.env.NO_DTS ? false : { entry: { index: "src/index.ts" } },
  clean: true,
  noExternal: [/^@spanrail\//],
  external: ["@modelcontextprotocol/server", "typescript", "zod", "culori"],
});
