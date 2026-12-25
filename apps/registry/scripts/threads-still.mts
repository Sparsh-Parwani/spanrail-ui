// Captures the live background threads, alone on transparency, into public/threads.avif for phones and reduced motion.
// Run against a built app: `pnpm --filter registry start -p 3107`, then `pnpm --filter registry threads`, then rebuild.
// The crossing point must land on 71% 40% of the picture; .threads-still in globals.css relies on it.
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.THUMBS_URL ?? "http://localhost:3107";
const out = path.resolve(import.meta.dirname, "../public/threads.avif");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1440, height: 900 } });
await page.goto(`${base}/?gl=any`, { waitUntil: "networkidle" });
await page.waitForSelector("canvas:not([data-gold-gate])", { state: "attached" });
// The draw-in takes about 2.5 seconds of drawn frames, far longer in wall time under software rendering.
await page.waitForTimeout(25_000);
const hub = await page.locator("[data-gold-gate]").evaluate((el) => {
  const b = el.getBoundingClientRect();
  return { x: (b.left + b.width / 2) / innerWidth, y: (b.top + b.height / 2) / innerHeight };
});
await page.addStyleTag({
  content: "html, body { background: transparent !important } body * { visibility: hidden !important } body canvas:not([data-gold-gate]) { visibility: visible !important }",
});
const shot = await page.screenshot({ omitBackground: true });
const { size } = await sharp(shot).avif({ quality: 50 }).toFile(out);
console.log(out, hub, `${size} bytes`);
await browser.close();
