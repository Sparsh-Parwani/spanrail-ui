import { render } from "@testing-library/react";
import { axe } from "vitest-axe";
import { expect, it } from "vitest";

it("axe + jest-dom matchers are wired", async () => {
  const { container, getByRole } = render(<main><h1>Hello</h1></main>);
  expect(getByRole("heading")).toBeInTheDocument();
  expect(await axe(container)).toHaveNoViolations();
});
