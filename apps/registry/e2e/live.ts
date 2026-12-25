import type { Page } from "@playwright/test";

/** Resolves once React runs the demo on a component page. Until then its buttons are only HTML, and a click does nothing. */
export async function live(page: Page) {
  await page.waitForFunction(() => {
    const control = document.querySelector("main .card :is(button, a, input, textarea)");
    return !control || Object.keys(control).some((key) => key.startsWith("__reactProps"));
  });
}
