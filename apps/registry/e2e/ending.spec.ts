import { expect, test, type Page } from "@playwright/test";

const drop = (page: Page) =>
  page.locator(".split-text [data-letter]").evaluateAll((els) => Math.max(...els.map((el) => new DOMMatrix(getComputedStyle(el).transform).f)));

test("install: the command follows the picked components, at any width", async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  const install = page.locator("#install");
  await install.getByRole("button", { name: /Triage bar/ }).click();
  await expect(install.getByLabel("Terminal").locator("code")).toHaveText("npx shadcn@latest add @spanrail/approval-gate @spanrail/triage-bar");
  await install.getByRole("button", { name: "Pick all" }).click();
  await expect(install.getByRole("button", { pressed: true })).toHaveCount(8);
  await expect(install.getByRole("status").filter({ hasText: "Adds 8 files" })).toBeVisible();
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test("install: picking never resizes the card", async ({ page }) => {
  for (const width of [360, 820, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    await page.goto("/");
    const install = page.locator("#install");
    const card = install.locator(".card");
    const size = () => card.evaluate((el: HTMLElement) => el.offsetHeight);
    await card.scrollIntoViewIfNeeded();
    const one = await size();
    await install.getByRole("button", { name: "Pick all" }).click();
    expect(await size(), `${width}px, all picked`).toBe(one);
    await install.getByRole("button", { name: "Clear" }).click();
    expect(await size(), `${width}px, none picked`).toBe(one);
  }
});

test("footer: the wordmark rises, fills the width and is never cut", async ({ page }) => {
  await page.goto("/");
  const mark = page.locator(".split-text");
  // Armed while below the screen: proves the entry motion runs, so the settled check below means something.
  await expect.poll(() => drop(page)).toBeGreaterThan(0);
  await mark.scrollIntoViewIfNeeded();
  await expect.poll(() => drop(page)).toBe(0);
  for (const width of [360, 768, 1440]) {
    await page.setViewportSize({ width, height: 900 });
    const [word, box] = await mark.evaluate((el) => {
      const all = [...el.children].map((c) => c.getBoundingClientRect());
      return [all.at(-1)!.right - all[0]!.left, el.clientWidth];
    });
    expect(word, `${width}px`).toBeLessThanOrEqual(box!);
    expect(word, `${width}px`).toBeGreaterThan(box! * 0.95);
  }
});

test("footer: settled from the start under reduced motion, on every kind of page", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const path of ["/", "/components/secret-field"]) {
    await page.goto(path);
    await page.waitForLoadState("networkidle");
    expect(await drop(page)).toBe(0);
    // The still threads belong to the home page only.
    await expect(page.locator(".threads-finale")).toBeVisible({ visible: path === "/" });
  }
});
