import { existsSync, readdirSync, readFileSync, statSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";

const root = join(__dirname, "..");
const FORBIDDEN = /vendor\/|react-bits|SplitText|split-text|StaggeredMenu|staggered-menu|WebThreads|web-threads|DepthCarousel|depth-carousel/i;

function walk(dir: string): string[] {
  return readdirSync(dir).flatMap((n) => {
    const p = join(dir, n);
    return statSync(p).isDirectory() ? walk(p) : [p];
  });
}

describe("vendored website code stays out of the registry", () => {
  it("registry component sources never import or mention vendored code", () => {
    const files = walk(join(root, "registry")).filter((f) => /\.(tsx?|json|css)$/.test(f));
    expect(files.length).toBeGreaterThan(0);
    for (const f of files) expect(readFileSync(f, "utf8"), f).not.toMatch(FORBIDDEN);
  });
  // registry.json and public/r are generated, so they only exist after a build.
  it("generated registry files, when present, contain no vendored code", () => {
    const manifest = join(root, "registry.json");
    if (existsSync(manifest)) expect(readFileSync(manifest, "utf8")).not.toMatch(FORBIDDEN);
    const dir = join(root, "public", "r");
    if (!existsSync(dir)) return;
    for (const f of readdirSync(dir).filter((n) => n.endsWith(".json"))) {
      expect(readFileSync(join(dir, f), "utf8"), f).not.toMatch(FORBIDDEN);
    }
  });
});
