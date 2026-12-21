import path from "node:path";
import { defineConfig } from "vitest/config";

export default defineConfig({
  test: {
    environment: "jsdom",
    globals: false,
    setupFiles: ["./test/setup.ts"],
    include: ["src/**/*.test.{ts,tsx}", "registry/**/*.test.{ts,tsx}", "test/**/*.test.{ts,tsx}"],
  },
  resolve: {
    alias: {
      "@/registry": path.resolve(__dirname, "./registry"),
      "@": path.resolve(__dirname, "./src"),
    },
  },
  esbuild: { jsx: "automatic" },
});
