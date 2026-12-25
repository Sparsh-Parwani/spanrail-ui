// Photographs the real hero as the social card, src/app/opengraph-image.jpg.
// Run against a built app: `pnpm --filter registry start -p 3107`, then `pnpm --filter registry card`, then rebuild.
import path from "node:path";
import { chromium } from "@playwright/test";
import sharp from "sharp";

const base = process.env.THUMBS_URL ?? "http://localhost:3107";
const out = path.resolve(import.meta.dirname, "../src/app/opengraph-image.jpg");
const browser = await chromium.launch();
const page = await browser.newPage({ viewport: { width: 1200, height: 630 } });
// Only the name, the headline, its line and the gate stay, sized to read in a small preview. Added before the threads start,
// so they cross behind the gate where it ends up.
await page.addInitScript(() => {
  addEventListener("DOMContentLoaded", () => {
    const style = document.createElement("style");
    style.textContent = `
      header nav, header a:not([href="/"]), #stage, #hero ~ :not(p:first-of-type) { display: none !important }
      header a[href="/"] { scale: 1.5; transform-origin: left center; translate: 0 1.25rem }
      #start { padding-top: 4.5rem !important }
      #hero { font-size: 5rem !important }
      #hero + p { font-size: 1.4rem !important; margin-top: 1.75rem !important; white-space: nowrap }
    `;
    document.head.append(style);
  });
});
await page.goto(`${base}/?gl=any`, { waitUntil: "networkidle" });
await page.waitForSelector("canvas:not([data-gold-gate])", { state: "attached" });
// The draw-in takes about 2.5 seconds of drawn frames, far longer in wall time under software rendering.
await page.waitForTimeout(25_000);
const { size } = await sharp(await page.screenshot()).jpeg({ quality: 88, mozjpeg: true }).toFile(out);
console.log(out, `${size} bytes`);
await browser.close();
