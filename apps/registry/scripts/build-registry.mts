/**
 * Generates registry.json from each item's *.meta.ts (single source of truth) plus the
 * generated theme item, then runs `shadcn build` to emit public/r/*.json.
 */
import { execSync } from "node:child_process";
import { readdirSync, readFileSync, writeFileSync } from "node:fs";
import { join, dirname } from "node:path";
import { fileURLToPath, pathToFileURL } from "node:url";
import type { ComponentMeta } from "@spanrail/meta";

const root = join(dirname(fileURLToPath(import.meta.url)), "..");
const itemsDir = join(root, "registry", "spanrail");
const homepage = process.env.REGISTRY_HOMEPAGE ?? "http://localhost:3000";

const theme = JSON.parse(
  readFileSync(join(root, "..", "..", "packages", "tokens", "dist", "registry-theme.json"), "utf8"),
);
// Registry item names are un-namespaced; the @spanrail namespace comes from the user's components.json.
theme.name = "theme-spanrail";

const items: unknown[] = [theme];
for (const dir of readdirSync(itemsDir, { withFileTypes: true }).filter((d) => d.isDirectory())) {
  const mod = (await import(pathToFileURL(join(itemsDir, dir.name, `${dir.name}.meta.ts`)).href)) as Record<string, unknown>;
  const meta = Object.values(mod).find((v): v is ComponentMeta => typeof v === "object" && v !== null && "props" in v);
  if (!meta || meta.name !== dir.name) throw new Error(`${dir.name}: meta missing or name mismatch`);
  items.push({
    name: meta.name,
    type: "registry:component",
    title: meta.title,
    description: meta.purpose,
    dependencies: meta.dependencies,
    registryDependencies: meta.registryDependencies,
    files: [{ path: `registry/spanrail/${meta.name}/${meta.name}.tsx`, type: "registry:component" }],
  });
}

writeFileSync(
  join(root, "registry.json"),
  JSON.stringify({ $schema: "https://ui.shadcn.com/schema/registry.json", name: "spanrail", homepage, items }, null, 2) + "\n",
);
execSync("pnpm exec shadcn build", { cwd: root, stdio: "inherit" });
console.log(`registry built: ${items.length} items`);
