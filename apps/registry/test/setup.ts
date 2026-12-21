import "@testing-library/jest-dom/vitest";
import { cleanup } from "@testing-library/react";
import * as axeMatchers from "vitest-axe/matchers";
import { afterEach, expect } from "vitest";

expect.extend(axeMatchers);
afterEach(cleanup);

// Node-environment tests (route handlers) have no DOM, so DOM shims are conditional.
if (typeof window !== "undefined") {
  // axe probes canvas for color-contrast, which jsdom cannot do. Contrast is covered by the
  // tokens test and Playwright; stubbing keeps the output free of "Not implemented" noise.
  HTMLCanvasElement.prototype.getContext = (() => null) as typeof HTMLCanvasElement.prototype.getContext;

  // jsdom lacks pointer capture, which sonner and Base UI call during pointer interactions.
  Element.prototype.setPointerCapture ??= () => {};
  Element.prototype.releasePointerCapture ??= () => {};
  Element.prototype.hasPointerCapture ??= () => false;
}
