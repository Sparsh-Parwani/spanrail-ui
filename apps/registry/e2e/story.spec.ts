import { expect, test, type Page } from "@playwright/test";

test.skip(({ isMobile }) => isMobile, "The story needs a wide screen");

const names = (page: Page) => page.getByRole("tablist", { name: "Components" }).getByRole("tab");
const current = (page: Page) => names(page).evaluateAll((els) => els.findIndex((el) => el.getAttribute("aria-selected") === "true"));
/** Scrolls to a point of the pinned stretch, from 0 (just pinned) to 1 (about to leave). */
const at = (page: Page, p: number) =>
  page.evaluate((p) => {
    const track = document.querySelector<HTMLElement>("#cue-sheet .story-track")!;
    const pin = document.querySelector<HTMLElement>("#cue-sheet .story-pin")!;
    const start = track.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(pin).top);
    scrollTo({ top: start + p * (track.offsetHeight - pin.offsetHeight), behavior: "instant" });
  }, p);
const pinTop = (page: Page) => page.locator("#cue-sheet .story-pin").evaluate((el) => Math.round(el.getBoundingClientRect().top));

test("story: scrolling turns every card in order while the deck stays put", async ({ page }) => {
  await page.goto("/");
  const tops = new Set<number>();
  for (let i = 0; i < 8; i++) {
    await at(page, (i + 0.5) / 8);
    await expect.poll(() => current(page)).toBe(i);
    tops.add(await pinTop(page));
  }
  expect(tops.size).toBe(1);
  await at(page, 0.02);
  await expect.poll(() => current(page)).toBe(0);
});

test("story: a card picked by hand stays, and scrolling goes on from there", async ({ page }) => {
  await page.goto("/");
  await at(page, 0.02);
  await names(page).nth(5).click();
  await page.waitForTimeout(400);
  expect(await current(page)).toBe(5);
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 230);
  await expect.poll(() => current(page)).toBe(6);
  // Picked from above the pinned stretch, the page travels there without turning other cards on the way.
  await page.evaluate(() => document.querySelector("#cue-sheet")!.scrollIntoView({ behavior: "instant" }));
  await expect.poll(() => current(page)).toBe(0);
  await names(page).nth(3).click();
  await page.waitForTimeout(1500);
  expect(await current(page)).toBe(3);
});

test("story: scrolling never takes a card from someone typing in it", async ({ page }) => {
  await page.goto("/");
  await at(page, 3.5 / 8);
  const field = page.locator("#piece-panel [data-live] input:not([readonly])").first();
  await field.focus();
  await at(page, 6.5 / 8);
  await page.waitForTimeout(400);
  expect(await current(page)).toBe(3);
  await field.blur();
  await at(page, 6.6 / 8);
  await expect.poll(() => current(page)).toBe(6);
});

test("story: no pinning under reduced motion or on short screens", async ({ page }) => {
  const position = () => page.locator("#cue-sheet .story-pin").evaluate((el) => getComputedStyle(el).position);
  await page.goto("/");
  expect(await position()).toBe("sticky");
  await page.setViewportSize({ width: 1280, height: 600 });
  expect(await position()).toBe("static");
  await page.setViewportSize({ width: 1280, height: 720 });
  await page.emulateMedia({ reducedMotion: "reduce" });
  expect(await position()).toBe("static");
});

test("story: the agent run plays from step 1 to 4 while it stays put, then the page moves on", async ({ page }) => {
  await page.goto("/");
  const pin = page.locator("#agents .story-pin");
  const steps = page.getByRole("tablist", { name: "An agent's run" }).getByRole("tab");
  const step = () => steps.evaluateAll((els) => els.findIndex((el) => el.getAttribute("aria-selected") === "true"));
  const to = (p: number) =>
    pin.evaluate((el, p) => {
      const track = el.parentElement!;
      const start = track.getBoundingClientRect().top + scrollY - parseFloat(getComputedStyle(el).top);
      scrollTo({ top: start + p * (track.offsetHeight - (el as HTMLElement).offsetHeight), behavior: "instant" });
    }, p);
  const box = () => pin.evaluate((el) => ({ top: Math.round(el.getBoundingClientRect().top), bottom: el.getBoundingClientRect().bottom }));
  await expect.poll(step).toBe(0);
  const tops = new Set<number>();
  for (let i = 0; i < 4; i++) {
    await to((i + 0.5) / 4);
    await expect.poll(step).toBe(i);
    const at = await box();
    tops.add(at.top);
    expect(at.top).toBeGreaterThanOrEqual(64);
    expect(at.bottom).toBeLessThanOrEqual(page.viewportSize()!.height);
  }
  expect(tops.size).toBe(1);
  await to(1.2);
  expect((await box()).top).toBeLessThan([...tops][0]!);
  expect(await step()).toBe(3);

  // A step picked by hand stays, and the wheel goes on from there.
  await to(0.02);
  await expect.poll(step).toBe(0);
  await steps.nth(1).click();
  await page.waitForTimeout(400);
  expect(await step()).toBe(1);
  await page.mouse.move(640, 400);
  await page.mouse.wheel(0, 250);
  await expect.poll(step).toBe(2);
});
