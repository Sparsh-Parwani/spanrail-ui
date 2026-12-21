import { expect, test } from "@playwright/test";

test("streaming-form: values arrive with zero cumulative layout shift", async ({ page }) => {
  await page.goto("/components/streaming-form");
  await expect(page.getByLabel("Order ID")).toHaveValue("ord_1042");
  // Let fonts and late layout settle, then observe only what the stream causes.
  await page.evaluate(() => document.fonts.ready);
  await page.waitForTimeout(500);
  await page.evaluate(() => {
    const w = window as unknown as { __cls: number };
    w.__cls = 0;
    new PerformanceObserver((list) => {
      for (const e of list.getEntries() as unknown as { value: number; hadRecentInput: boolean }[]) if (!e.hadRecentInput) w.__cls += e.value;
    }).observe({ type: "layout-shift", buffered: false });
  });
  await page.getByRole("button", { name: "Replay stream" }).click();
  await expect(page.getByLabel("Order ID")).toHaveValue("");
  await expect(page.getByRole("status").first()).toContainText(/receiving/i);
  await expect(page.getByRole("button", { name: "Submit" })).toBeEnabled({ timeout: 10_000 });
  await expect(page.getByLabel("Order ID")).toHaveValue("ord_1042");
  expect(await page.evaluate(() => (window as unknown as { __cls: number }).__cls)).toBe(0);
});

test("triage-bar: keyboard moves through the queue and decides", async ({ page, isMobile }) => {
  test.skip(isMobile, "Keyboard shortcuts are a desktop interaction");
  await page.goto("/components/triage-bar");
  const queue = page.getByRole("list").filter({ hasText: "ord_1042 refund" });
  await expect(page.getByRole("toolbar")).toContainText("1 of 5");
  await page.keyboard.press("a");
  await expect(page.getByRole("toolbar")).toContainText("2 of 5");
  await page.keyboard.press("r");
  await page.keyboard.press("k");
  await expect(page.getByRole("toolbar")).toContainText("2 of 5");
  await expect(queue).toContainText("approved");
  await expect(queue).toContainText("rejected");
});

test("approval-gate: irreversible call cannot be approved without the typed phrase", async ({ page }) => {
  await page.goto("/components/approval-gate");
  await page.getByRole("button", { name: /^approve/i }).first().click();
  const confirm = page.getByRole("button", { name: /confirm and approve/i });
  await expect(confirm).toBeDisabled();
  await page.getByLabel(/type approve/i).fill("approve");
  await expect(confirm).toBeEnabled();
  await confirm.click();
  await expect(page.getByText("Approved. No execution happens in this demo.")).toBeVisible();
});

test("optimistic-toast: failure injection rolls the row back and says why", async ({ page }) => {
  await page.goto("/components/optimistic-toast");
  await page.getByLabel("Inject server failure").check();
  await page.getByRole("button", { name: "Archive" }).click();
  await expect(page.getByTestId("optimistic-status")).toContainText("Archived");
  await expect(page.getByText(/injected failure\. change rolled back/i)).toBeVisible();
  await expect(page.getByTestId("optimistic-status")).toContainText("Active");
});

test("llms.txt and registry JSON are served", async ({ request }) => {
  const llms = await request.get("/llms.txt");
  expect(llms.ok()).toBe(true);
  expect(await llms.text()).toContain("Never use `asChild`");
  const item = await request.get("/r/approval-gate.json");
  expect(item.ok()).toBe(true);
  expect((await item.json()).name).toBe("approval-gate");
});

test("home: scrolling the pinned story swaps the live cue and the jump buttons seek", async ({ page, isMobile }) => {
  test.skip(isMobile, "the pinned stage is desktop only; phones get the plain cue list");
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const sheet = page.locator("#cue-sheet");
  await expect(sheet).toBeVisible();
  await page.evaluate(() => document.getElementById("cue-sheet")!.scrollIntoView());
  await expect(page.getByText("Cue 01 of 08")).toBeVisible();
  await page.getByRole("button", { name: /Cue 05: / }).click();
  await expect(page.getByText("Cue 05 of 08")).toBeVisible({ timeout: 8000 });
  await expect(page.getByRole("button", { name: /Cue 05: / })).toHaveAttribute("aria-current", "step");
});

test("home: reduced motion gets the plain readable cue list", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "Optimistic toast" })).toBeVisible();
  await expect(page.locator("[data-cue]")).toHaveCount(8);
});
