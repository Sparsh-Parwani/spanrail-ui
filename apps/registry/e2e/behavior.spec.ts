import { expect, test } from "@playwright/test";
import { live } from "./live";

test("streaming-form: values arrive with zero cumulative layout shift", async ({ page }) => {
  await page.goto("/components/streaming-form");
  await live(page);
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
  await live(page);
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
  await live(page);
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
  await live(page);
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

test("home: the carousel selects by click, arrow keys and buttons, running one demo", async ({ page }) => {
  await page.goto("/");
  const tabs = page.getByRole("tablist", { name: "Components" }).getByRole("tab");
  await expect(tabs).toHaveCount(8);
  const panel = page.locator("#piece-panel");
  await tabs.filter({ hasText: "Secret field" }).click();
  await expect(panel.getByRole("button", { name: "I have stored this key" })).toBeVisible();
  await page.keyboard.press("ArrowRight");
  await expect(tabs.filter({ hasText: "Optimistic toast" })).toBeFocused();
  await expect(tabs.filter({ hasText: "Optimistic toast" })).toHaveAttribute("aria-selected", "true");
  await expect(panel.getByRole("button", { name: "Archive" })).toBeVisible();
  await expect(panel.locator("[data-live]")).toHaveCount(1);
  await page.keyboard.press("Home");
  await expect(tabs.first()).toBeFocused();
  // Only the front card is exposed: the ones behind are hidden from assistive tech and cannot be focused.
  await expect(panel.getByRole("heading")).toHaveText(["Approval gate"]);
  await page.getByRole("button", { name: "Previous component" }).click();
  await expect(tabs.last()).toHaveAttribute("aria-selected", "true");
  await page.getByRole("button", { name: "Next component" }).click();
  await expect(tabs.first()).toHaveAttribute("aria-selected", "true");
});

test("home: jumping ahead turns every card in between, one by one", async ({ page }) => {
  await page.goto("/");
  const tabs = page.getByRole("tablist", { name: "Components" }).getByRole("tab");
  await tabs.nth(0).click();
  await expect(page.locator('[data-card="0"] [data-live]')).toHaveCount(1);
  await page.evaluate(() => {
    const w = window as unknown as { __turned: number[] };
    w.__turned = [];
    document.querySelectorAll<HTMLElement>("[data-card]").forEach((card) => {
      new MutationObserver(() => {
        const angle = Number(/rotateY\((-?[\d.]+)deg/.exec(card.style.transform)?.[1] ?? 0);
        const i = Number(card.dataset.card);
        if (angle < -4 && w.__turned.at(-1) !== i) w.__turned.push(i);
      }).observe(card, { attributes: true, attributeFilter: ["style"] });
    });
  });
  const turned = () => page.evaluate(() => (window as unknown as { __turned: number[] }).__turned.splice(0));
  await tabs.nth(3).click();
  await expect(page.locator('[data-card="3"] [data-live]')).toHaveCount(1);
  expect(await turned()).toEqual([0, 1, 2]);
  await tabs.nth(1).click();
  await expect(page.locator('[data-card="1"] [data-live]')).toHaveCount(1);
  expect(await turned()).toEqual([2, 1]);
});

test("home: every carousel card shows its whole component", async ({ page }) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const tabs = page.getByRole("tablist", { name: "Components" }).getByRole("tab");
  for (let i = 0; i < 8; i++) {
    await tabs.nth(i).click();
    const live = page.locator("[data-front] [data-live]");
    await expect(live.locator("> :not(picture)").first()).toBeVisible();
    const fit = await live.evaluate((el) => {
      const card = el.closest("[data-front]")!.getBoundingClientRect();
      const own = el.getBoundingClientRect();
      // Screen-reader-only text may sit outside: it is never seen.
      const seen = [...el.querySelectorAll("*:not(.sr-only)")].map((x) => x.getBoundingClientRect().right);
      return { wide: Math.max(...seen) - own.right, right: card.right - own.right, bottom: card.bottom - own.bottom };
    });
    expect(fit.wide).toBeLessThanOrEqual(0.5);
    expect(fit.right).toBeGreaterThan(0);
    expect(fit.bottom).toBeGreaterThan(0);
  }
});

test("home: the carousel never takes over scrolling or a component's own controls", async ({ page, isMobile }) => {
  test.skip(isMobile, "needs a mouse");
  await page.goto("/");
  const tabs = page.getByRole("tablist", { name: "Components" }).getByRole("tab");
  const front = page.locator("[data-front]");
  const slider = tabs.filter({ hasText: "Autonomy slider" });
  await slider.click();
  const thumb = front.getByRole("slider");
  await expect(thumb).toBeAttached();

  // Dragging the slider moves the slider, and its arrow keys stay with it.
  const before = Number(await thumb.inputValue());
  const track = (await front.locator("[data-live]").boundingBox())!;
  await thumb.focus();
  await page.keyboard.press("ArrowRight");
  expect(Number(await thumb.inputValue())).toBeGreaterThan(before);
  await page.mouse.move(track.x + track.width * 0.45, track.y + 55);
  await page.mouse.down();
  await page.mouse.move(track.x + track.width * 0.9, track.y + 55, { steps: 6 });
  await page.mouse.up();
  await expect(slider).toHaveAttribute("aria-selected", "true");

  // The wheel scrolls the page with the pointer over a card.
  const y = await page.evaluate(() => window.scrollY);
  await page.mouse.wheel(0, 200);
  await expect.poll(() => page.evaluate(() => window.scrollY)).toBeGreaterThan(y + 100);
  // That scroll may turn the card: the deck is pinned to the scroll on desktop (story.spec.ts).

  // Arrow keys inside a text field move the caret, not the carousel.
  await tabs.filter({ hasText: "Streaming form" }).click();
  await front.getByLabel("Order ID").fill("ord_7");
  await page.keyboard.press("ArrowLeft");
  await expect(front.getByLabel("Order ID")).toHaveValue("ord_7");
  await expect(tabs.filter({ hasText: "Streaming form" })).toHaveAttribute("aria-selected", "true");

  // Dragging a card's title bar does move the carousel.
  await page.locator("#piece-panel").evaluate((el) => el.scrollIntoView({ block: "center", behavior: "instant" }));
  const bar = (await front.locator("[data-carousel-handle]").boundingBox())!;
  await page.mouse.move(bar.x + bar.width * 0.7, bar.y + 20);
  await page.mouse.down();
  await page.mouse.move(bar.x + bar.width * 0.2, bar.y + 20, { steps: 12 });
  await page.waitForTimeout(150);
  await page.mouse.up();
  await expect(tabs.filter({ hasText: "Citation inspector" })).toHaveAttribute("aria-selected", "true");
  await expect(front).toHaveCount(1);
});

test("nav stays visible after scrolling a long way", async ({ page }) => {
  await page.goto("/");
  await page.evaluate(() => window.scrollTo(0, document.documentElement.scrollHeight));
  await expect(page.getByRole("link", { name: "Spanrail UI" }).first()).toBeInViewport();
  const top = await page.getByRole("banner").evaluate((h) => Math.round(h.getBoundingClientRect().top));
  expect(top).toBe(0);
});

test("mobile menu opens, closes on Escape and returns focus", async ({ page }) => {
  await page.setViewportSize({ width: 390, height: 800 });
  await page.goto("/");
  const btn = page.getByRole("button", { name: "Menu" });
  await btn.click();
  await expect(page.getByRole("navigation", { name: "Primary mobile" })).toBeVisible();
  await expect(page.locator("main")).toHaveAttribute("inert");
  await page.keyboard.press("Escape");
  await expect(page.locator("main")).not.toHaveAttribute("inert");
  await expect(page.getByRole("navigation", { name: "Primary mobile" })).toBeHidden();
  await expect(page.getByRole("button", { name: "Menu" })).toBeFocused();
});

test("footer credits the author and links to the portfolio", async ({ page }) => {
  await page.goto("/");
  const a = page.getByRole("link", { name: /Sparsh Parwani/ });
  await expect(a).toHaveAttribute("href", "https://sparshparwaniportfolio.vercel.app/");
  await expect(a).toHaveAttribute("target", "_blank");
  await expect(a).toHaveAttribute("rel", /noopener/);
});

test("home: phone gets two columns of names with no horizontal overflow", async ({ page }) => {
  await page.setViewportSize({ width: 360, height: 780 });
  await page.goto("/");
  const tabs = page.getByRole("tab");
  await tabs.filter({ hasText: "Tool waterfall" }).click();
  await expect(page.locator("#piece-panel")).toBeInViewport();
  // Read together: the tap starts a smooth scroll, so two separate reads can land on different frames.
  const [a, b] = await tabs.evaluateAll((els) => els.slice(0, 2).map((el) => el.getBoundingClientRect().top));
  expect(a).toBe(b);
  const over = await page.evaluate(() => document.documentElement.scrollWidth - document.documentElement.clientWidth);
  expect(over).toBeLessThanOrEqual(0);
});

test("home: background canvas only where the device should run it", async ({ page, isMobile }) => {
  test.skip(isMobile, "viewport is set explicitly below");
  const canvas = page.locator("canvas:not([data-gold-gate])");
  const still = page.locator(".threads-still");
  await page.goto("/?gl=any");
  await expect(canvas).toHaveCount(1);
  await expect(still).toBeHidden();
  // Where the canvas does not run, a still of the same threads takes its place.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(canvas).toHaveCount(0);
  await expect(still).toBeVisible();
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await page.setViewportSize({ width: 390, height: 800 });
  await expect(canvas).toHaveCount(0);
  await expect(still).toBeVisible();
});

test("home: the gate swells under the cursor", async ({ page, isMobile }) => {
  test.skip(isMobile, "needs a mouse");
  // Reduced motion holds the gate still, so any change comes from the cursor.
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/");
  const gate = page.locator("[data-gold-gate]");
  const lit = () =>
    gate.evaluate((c: HTMLCanvasElement) => {
      const px = c.getContext("2d")!.getImageData(0, 0, c.width, c.height).data;
      let sum = 0;
      for (let i = 3; i < px.length; i += 4) sum += px[i]!;
      return sum;
    });
  await expect.poll(lit).toBeGreaterThan(0);
  const rest = await lit();
  const box = (await gate.boundingBox())!;
  await page.mouse.move(box.x + box.width * 0.65, box.y + box.height * 0.6);
  await expect.poll(lit).toBeGreaterThan(rest * 1.1);
  await page.mouse.move(5, 5);
  await expect.poll(lit).toBe(rest);
});

test("home: software rendering never runs the background canvas", async ({ page }) => {
  await page.goto("/");
  await page.waitForTimeout(2500);
  const software = await page.evaluate(() => {
    const gl = document.createElement("canvas").getContext("webgl2");
    const info = gl?.getExtension("WEBGL_debug_renderer_info");
    return !gl || (!!info && /swiftshader|llvmpipe|software/i.test(String(gl.getParameter(info.UNMASKED_RENDERER_WEBGL))));
  });
  test.skip(!software, "this machine has a real GPU");
  await expect(page.locator("canvas:not([data-gold-gate])")).toHaveCount(0);
});

test("home: approving in the hero demo opens the gate, and reset closes it", async ({ page }) => {
  await page.goto("/");
  const demo = page.getByRole("group", { name: "Live Approval gate demo" });
  await expect(page.getByRole("img", { name: "A golden gate, closed" })).toBeVisible();
  await demo.getByRole("button", { name: /^approve/i }).first().click();
  await demo.getByLabel(/type approve/i).fill("approve");
  await demo.getByRole("button", { name: /confirm and approve/i }).click();
  await expect(page.getByRole("img", { name: "A golden gate, open" })).toBeVisible();
  await demo.getByRole("button", { name: "Reset demo" }).click();
  await expect(page.getByRole("img", { name: "A golden gate, closed" })).toBeVisible();
});
