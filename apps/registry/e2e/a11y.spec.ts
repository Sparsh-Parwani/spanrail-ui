import AxeBuilder from "@axe-core/playwright";
import { catalog } from "@spanrail/catalog";
import { expect, test, type Page } from "@playwright/test";

const THEMES = ["obsidian", "light", "high-contrast"] as const;
const TAGS = ["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa"];
const PAGES = ["/", ...catalog.map((c) => `/components/${c.name}`)];

async function open(page: Page, path: string, theme: string) {
  await page.addInitScript((t) => localStorage.setItem("sr-theme", t), theme);
  await page.goto(path);
  await expect(page.locator("html")).toHaveAttribute("data-theme", theme);
}

async function scan(page: Page) {
  const { violations } = await new AxeBuilder({ page }).withTags(TAGS).analyze();
  const summary = violations.map((v) => `${v.id} (${v.impact}): ${v.nodes.slice(0, 3).map((n) => n.target.join(" ")).join(" | ")}`);
  expect(summary, summary.join("\n")).toEqual([]);
}

for (const theme of THEMES) {
  for (const path of PAGES) {
    test(`axe WCAG 2.2 AA: ${path} [${theme}]`, async ({ page }) => {
      await open(page, path, theme);
      await scan(page);
    });
  }
}

// Interactive states render different DOM, so scan them too.
for (const theme of THEMES) {
  test(`axe: approval-gate edit form and typed confirmation [${theme}]`, async ({ page }) => {
    await open(page, "/components/approval-gate", theme);
    await page.getByRole("button", { name: /edit payload/i }).click();
    await expect(page.getByLabel("Edited JSON payload")).toBeVisible();
    await scan(page);
    await page.getByRole("button", { name: "Cancel" }).click();
    await page.getByRole("button", { name: /^approve/i }).first().click();
    await expect(page.getByRole("button", { name: /confirm and approve/i })).toBeVisible();
    await scan(page);
  });

  test(`axe: citation popover open [${theme}]`, async ({ page }) => {
    await open(page, "/components/citation-inspector", theme);
    await page.getByRole("button", { name: /source 1/i }).click();
    await expect(page.getByRole("dialog")).toBeVisible();
    await scan(page);
  });

  test(`axe: waterfall expanded and secret revealed [${theme}]`, async ({ page }) => {
    await open(page, "/components/tool-waterfall", theme);
    await page.getByRole("button", { name: /spend_policy/ }).click();
    await scan(page);
    await open(page, "/components/secret-field", theme);
    await page.getByRole("button", { name: "Create demo key" }).click();
    await page.getByRole("button", { name: "Reveal" }).click();
    await scan(page);
  });
}
