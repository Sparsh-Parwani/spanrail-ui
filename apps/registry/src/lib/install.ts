import { readFileSync } from "node:fs";
import { join } from "node:path";
import { catalog, installCommand } from "@spanrail/catalog";

/** What the install picker offers, read at build time: each component's registry address and the length of the file it adds. */
export function installPieces() {
  return catalog.map((c) => {
    const command = installCommand(c.name);
    const cut = command.lastIndexOf(" ");
    const source = readFileSync(join(process.cwd(), "registry", "spanrail", c.name, `${c.name}.tsx`), "utf8");
    return { name: c.name, title: c.title, add: command.slice(0, cut), address: command.slice(cut + 1), lines: source.trimEnd().split("\n").length };
  });
}

export type InstallPiece = ReturnType<typeof installPieces>[number];
