import { expect, test, type Page } from "@playwright/test";

const tabs = (page: Page) => page.getByRole("tablist", { name: "An agent's run" }).getByRole("tab");
const shift = (page: Page) =>
  page.locator(".agent-run [data-active] [data-row]").evaluateAll((els) => Math.max(...els.map((el) => new DOMMatrix(getComputedStyle(el).transform).e)));

// test/agent-run.test.tsx checks the output against the validator. This checks that it is served without JavaScript.
test("agents: the HTML already holds every error and the passing fix", async ({ request }) => {
  const html = await (await request.get("/")).text();
  const errors = html.match(/data-issue=""/g)?.length ?? 0;
  expect(errors).toBeGreaterThan(0);
  expect(html).toContain(`${errors} errors`);
  expect(html).toContain("missing-callback");
  expect(html).toContain("valid: true");
});

test("agents: steps open by click, arrow keys, Home and End", async ({ page, isMobile }) => {
  await page.goto("/");
  await expect(tabs(page)).toHaveCount(4);
  // On desktop the run plays with the scroll from step 1 (story.spec.ts). Elsewhere it opens on the rejection.
  await expect(tabs(page).nth(isMobile ? 2 : 0)).toHaveAttribute("aria-selected", "true");
  await tabs(page).nth(2).click();
  const panel = page.locator("#agents").getByRole("tabpanel");
  await expect(panel).toHaveCount(1);
  await expect(panel).toContainText("missing-callback");
  await tabs(page).nth(1).click();
  await expect(panel).toContainText("riskReason");
  await page.keyboard.press("Home");
  await expect(tabs(page).first()).toBeFocused();
  await expect(panel).toContainText("Approval gate");
  await page.keyboard.press("End");
  await expect(panel).toContainText("valid: true");
  await page.keyboard.press("ArrowDown");
  await expect(tabs(page).first()).toHaveAttribute("aria-selected", "true");
});

test("agents: rows slide in and settle", async ({ page }) => {
  await page.goto("/");
  // Armed while below the screen: proves the entry motion runs, so the settled check below means something.
  await expect.poll(() => shift(page)).toBeGreaterThan(0);
  await page.locator("#agents [data-active]").scrollIntoViewIfNeeded();
  await page.locator("#agents [data-active] [data-row]").last().scrollIntoViewIfNeeded();
  await expect(page.locator(".agent-run")).toHaveAttribute("data-state", "run");
  await expect.poll(() => shift(page)).toBe(0);
});

test("agents: settled from the start under reduced motion", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await page.waitForLoadState("networkidle");
  expect(await shift(page)).toBe(0);
});

test("agents: every step fits a 360px phone, and the desktop stage keeps its height", async ({ page, isMobile }) => {
  if (isMobile) await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  const heights = new Set<number>();
  for (let i = 0; i < 4; i++) {
    await tabs(page).nth(i).click();
    // Rows overhang while they slide in, so measure once they have settled.
    await expect.poll(() => shift(page)).toBe(0);
    const cut = await page.locator("#agents [data-active]").evaluate((el) => el.scrollWidth - el.clientWidth);
    expect(cut).toBeLessThanOrEqual(0);
    const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
    expect(over).toBeLessThanOrEqual(0);
    heights.add(await page.locator("#agents [data-active]").evaluate((el) => (el as HTMLElement).offsetHeight));
  }
  if (!isMobile) expect(heights.size).toBe(1);
});

test("agents: a link to the section lands with its heading below the nav", async ({ page, isMobile }) => {
  test.skip(!isMobile, "Only phones skip the layout of sections that are off screen");
  for (const width of [360, 390, 430]) {
    await page.setViewportSize({ width, height: 844 });
    await page.goto("/");
    await page.locator('#start a[href="#agents"]').click();
    const top = () => page.locator("#agents-h").evaluate((el) => el.getBoundingClientRect().top);
    await expect.poll(top, { message: `${width}px` }).toBeLessThan(300);
    await page.waitForTimeout(1000);
    expect(await top(), `${width}px`).toBeGreaterThan(56);
  }
});
