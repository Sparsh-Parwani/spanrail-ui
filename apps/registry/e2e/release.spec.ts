import { expect, test } from "@playwright/test";
import { live } from "./live";

test("404: says so in the title and leads back to the components", async ({ page }) => {
  const res = await page.goto("/nope");
  expect(res?.status()).toBe(404);
  await expect(page).toHaveTitle("Page not found · Spanrail UI");
  await expect(page.locator("main").getByRole("link", { name: "Browse components" })).toHaveAttribute("href", "/#cue-sheet");
});

test("social card: a 1200 x 630 picture with alt text", async ({ page, request }) => {
  await page.goto("/");
  const meta = (name: string) => page.locator(`meta[property="og:image${name}"]`).getAttribute("content");
  expect(await meta(":width")).toBe("1200");
  expect(await meta(":height")).toBe("630");
  expect(await meta(":alt")).toContain("UI for agents that ask first");
  const { pathname, search } = new URL((await meta(""))!);
  const image = await request.get(pathname + search);
  expect(image.ok()).toBe(true);
  expect(image.headers()["content-type"]).toBe("image/jpeg");
});

test("component pages: tables fit a 360px phone without scrolling sideways", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Wide screens have room");
  await page.setViewportSize({ width: 360, height: 780 });
  for (const name of ["approval-gate", "triage-bar", "tool-waterfall", "streaming-form", "citation-inspector", "autonomy-slider", "secret-field", "optimistic-toast"]) {
    await page.goto(`/components/${name}`);
    await live(page);
    for (const label of ["Props table", "Keyboard interaction table"]) {
      const over = await page.getByRole("region", { name: label }).evaluate((el) => el.scrollWidth - el.clientWidth);
      expect(over, `${name}: ${label}`).toBeLessThanOrEqual(0);
    }
  }
});

test("footer: the still threads reach both edges of the screen", async ({ page, isMobile }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  for (const width of isMobile ? [360, 600, 767] : [1024, 1440, 1920]) {
    await page.setViewportSize({ width, height: 800 });
    await page.goto("/");
    const box = (await page.locator(".threads-finale").boundingBox())!;
    expect(box.x, `${width}px`).toBeLessThanOrEqual(0);
    expect(box.x + box.width, `${width}px`).toBeGreaterThanOrEqual(width);
  }
});

test("copy: the button says what happened and keeps its width", async ({ page, context }) => {
  await context.grantPermissions(["clipboard-read", "clipboard-write"]);
  await page.goto("/");
  const button = page.locator("#start").getByRole("button", { name: "Copy" });
  const width = () => button.evaluate((el) => el.getBoundingClientRect().width);
  const before = await width();
  await button.click();
  const done = page.locator("#start").getByRole("button", { name: "Copied" });
  await expect(done).toBeVisible();
  expect(await done.evaluate((el) => el.getBoundingClientRect().width)).toBeCloseTo(before, 0);
  await expect(button).toHaveText(/^Copy/, { timeout: 4000 });
});

test("deck: a demo that grows stays inside its card while the deck is pinned", async ({ page, isMobile }) => {
  test.skip(isMobile, "Nothing pins on phones");
  await page.goto("/");
  await page.getByRole("tablist", { name: "Components" }).getByRole("tab", { name: "Approval gate" }).click();
  await page.waitForTimeout(1200);
  const pin = page.locator("#cue-sheet .story-pin");
  const height = () => pin.evaluate((el) => (el as HTMLElement).offsetHeight);
  const before = await height();
  const card = page.locator("[data-front]");
  await card.getByRole("button", { name: /Edit payload/ }).click();
  const cancel = card.getByRole("button", { name: /Cancel/ });
  await cancel.scrollIntoViewIfNeeded();
  await expect(cancel).toBeInViewport({ ratio: 1 });
  expect(await height()).toBe(before);
  await cancel.click();
});

test("nav: highlights sections after moving between pages, and closes on phones", async ({ page, isMobile }) => {
  await page.goto("/components/triage-bar");
  await live(page);
  const logo = page.locator("header").getByRole("link", { name: "Spanrail UI" });
  if (isMobile) {
    const menu = page.locator("header button");
    await menu.click();
    await expect(menu).toHaveAttribute("aria-expanded", "true");
    await logo.click();
    await expect(page).toHaveURL(/\/$/);
    await expect(menu).toHaveAttribute("aria-expanded", "false");
    await expect(page.locator("main")).not.toHaveAttribute("inert", /.*/);
    return;
  }
  await logo.click();
  await expect(page.locator("#hero")).toBeVisible();
  await page.locator("#install").evaluate((el) => el.scrollIntoView({ behavior: "instant" }));
  const link = page.getByRole("navigation", { name: "Primary" }).getByRole("link", { name: "Install" });
  await expect(link).toHaveAttribute("aria-current", "location");
  // Component pages have a heading with the same id. It is not that section.
  await page.goto("/components/triage-bar");
  await live(page);
  await page.locator("#install").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  await page.waitForTimeout(400);
  await expect(link).not.toHaveAttribute("aria-current", "location");
});

test("secret field page: a second key can be revealed too", async ({ page }) => {
  await page.goto("/components/secret-field");
  await live(page);
  const create = page.getByRole("button", { name: "Create demo key" });
  for (let i = 0; i < 2; i++) {
    await create.click();
    await expect(page.getByRole("button", { name: /reveal/i })).toBeVisible();
    await page.getByRole("button", { name: /stored/i }).click();
    await expect(page.getByRole("button", { name: /reveal/i })).toBeHidden();
  }
});
