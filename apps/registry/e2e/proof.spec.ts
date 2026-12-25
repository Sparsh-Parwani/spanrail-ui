import { expect, test, type Page } from "@playwright/test";
import { proofMetrics } from "../src/lib/metrics";

const metrics = Object.values(proofMetrics());
const values = metrics.map((m) => String(m.value));
const digits = (page: Page) => page.locator("[data-metric] [data-digits]");
const smallest = (page: Page) =>
  page.locator(".proof-band [data-mark]").evaluateAll((els) => Math.min(...els.map((el) => new DOMMatrix(getComputedStyle(el).transform).a)));

test("proof: the HTML already holds the final numbers", async ({ request }) => {
  const html = await (await request.get("/")).text();
  for (const m of metrics) {
    expect(html).toContain(`data-digits="${m.value}">${m.value}<`);
    expect(html).toContain(m.caption);
  }
});

test("proof: numbers and marks settle on the real values after scrolling in", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator("[data-metric]")).toHaveCount(metrics.length);
  // Armed while below the screen: proves the entry motion runs, so the settled check below means something.
  await expect(digits(page).first()).toHaveText("0");
  expect(await smallest(page)).toBe(0);
  await page.locator("#proof-h").scrollIntoViewIfNeeded();
  await page.locator("[data-metric]").last().scrollIntoViewIfNeeded();
  await expect(digits(page)).toHaveText(values);
  await expect.poll(() => smallest(page)).toBe(1);
});

test("proof: settled from the start under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  await expect(digits(page)).toHaveText(values);
  expect(await smallest(page)).toBe(1);
});

test("proof: fits a 360px phone", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  const cut = await page.locator("[data-metric]").evaluateAll((els) => els.filter((el) => el.scrollWidth > el.clientWidth + 1).length);
  expect(cut).toBe(0);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
});
