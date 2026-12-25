import { readFileSync } from "node:fs";
import { join } from "node:path";
import { catalog } from "@spanrail/catalog";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { describe, expect, it } from "vitest";
import { InstallPicker } from "@/components/install-picker";
import { installPieces } from "@/lib/install";

const pieces = installPieces();
const command = () => screen.getByLabelText("Terminal").querySelector("code")!.textContent;

describe("install picker", () => {
  it("counts the lines of the files it installs", () => {
    expect(pieces.map((p) => p.name)).toEqual(catalog.map((c) => c.name));
    for (const p of pieces) {
      const lines = readFileSync(join(__dirname, "..", "registry", "spanrail", p.name, `${p.name}.tsx`), "utf8").trimEnd().split("\n");
      expect(p.lines, p.name).toBe(lines.length);
    }
  });

  it("every component brings the theme, as the page says", () => {
    for (const c of catalog) expect(c.registryDependencies, c.name).toContain("@spanrail/theme-spanrail");
  });

  it("builds one command from what is picked, in catalog order", async () => {
    render(<InstallPicker pieces={pieces} setup="{}" sketches={{}} />);
    expect(command()).toBe("npx shadcn@latest add @spanrail/approval-gate");
    await userEvent.click(screen.getByRole("button", { name: /Secret field/ }));
    await userEvent.click(screen.getByRole("button", { name: /Triage bar/ }));
    expect(command()).toBe("npx shadcn@latest add @spanrail/approval-gate @spanrail/triage-bar @spanrail/secret-field");
    await userEvent.click(screen.getByRole("button", { name: "Pick all" }));
    expect(command()!.match(/@spanrail\//g)).toHaveLength(catalog.length);
    expect(screen.getAllByRole("status").map((s) => s.textContent).join()).toContain(pieces.reduce((n, p) => n + p.lines, 0).toLocaleString("en-US"));
    await userEvent.click(screen.getByRole("button", { name: "Clear" }));
    expect(command()).toBe("npx shadcn@latest add @spanrail/theme-spanrail");
  });
});
