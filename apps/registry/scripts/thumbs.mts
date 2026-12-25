// Photographs every demo exactly as its carousel card shows it, into public/cards, and records the sizes.
// Run against a built app: `pnpm --filter registry start -p 3107`, then `pnpm --filter registry thumbs`, then rebuild.
import { mkdir, writeFile } from "node:fs/promises";
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";
import { catalog } from "@spanrail/catalog";

const base = process.env.THUMBS_URL ?? "http://localhost:3107";
const root = path.resolve(import.meta.dirname, "..");
await mkdir(path.join(root, "public/cards"), { recursive: true });

const sizes: Record<string, Record<string, [number, number]>> = {};
const browser = await chromium.launch();
for (const [size, options] of [
  ["lg", { viewport: { width: 1440, height: 1200 }, deviceScaleFactor: 1.5 }],
  ["sm", { viewport: { width: 390, height: 1400 }, deviceScaleFactor: 2, isMobile: true, hasTouch: true }],
] as const) {
  const context = await browser.newContext({ ...options, reducedMotion: "reduce" });
  const page = await context.newPage();
  await page.goto(base, { waitUntil: "networkidle" });
  for (const { name } of catalog) {
    await page.locator(`#piece-tab-${name}`).click();
    const demo = page.locator(`[data-demo="${name}"]`);
    await demo.locator("[data-live] > :not(picture)").first().waitFor();
    await page.waitForTimeout(700);
    const box = (await demo.boundingBox())!;
    const shot = await demo.screenshot();
    await sharp(shot).avif({ quality: 62 }).toFile(path.join(root, `public/cards/${name}-${size}.avif`));
    (sizes[name] ??= {})[size] = [Math.round(box.width), Math.round(box.height)];
    console.log(name, size, sizes[name][size]);
  }
  await context.close();
}
await browser.close();
await writeFile(path.join(root, "src/components/card-pictures.json"), JSON.stringify(sizes, null, 2) + "\n");
