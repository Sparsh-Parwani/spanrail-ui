import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/jetbrains-mono";
import { catalog } from "@spanrail/catalog";
import { ThemeSwitcher } from "@/components/theme-switcher";
import "./globals.css";

export const metadata: Metadata = {
  title: { default: "Spanrail UI", template: "%s · Spanrail UI" },
  description:
    "Eight accessible AI-governance components for shadcn, with an MCP server that validates what coding agents write.",
};

// Runs before paint so the saved theme never flashes. Value is validated against a fixed list.
const themeInit = `try{var t=localStorage.getItem("sr-theme");if(t==="light"||t==="high-contrast"||t==="obsidian")document.documentElement.dataset.theme=t}catch(e){}`;

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="obsidian" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: themeInit }} />
      </head>
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:rounded-md focus:bg-brand focus:px-3 focus:py-2 focus:text-brand-ink">
          Skip to content
        </a>
        <header className="sticky top-0 z-40 flex min-h-12 items-center justify-between gap-3 border-b border-line bg-surface px-4">
          <Link href="/" className="min-h-11 content-center font-semibold">
            Spanrail UI
          </Link>
          <ThemeSwitcher />
        </header>
        <div className="mx-auto flex max-w-6xl">
          <nav aria-label="Components" className="hidden w-60 shrink-0 border-r border-line p-3 lg:block">
            <ul className="space-y-0.5 text-[13px]">
              {catalog.map((c) => (
                <li key={c.name}>
                  <Link href={`/components/${c.name}`} className="block min-h-11 content-center rounded-md px-2.5 text-ink-secondary hover:bg-subtle hover:text-ink-primary">
                    {c.title}
                  </Link>
                </li>
              ))}
            </ul>
          </nav>
          <main id="main" className="min-w-0 flex-1 px-4 py-8 lg:px-10">
            {children}
          </main>
        </div>
      </body>
    </html>
  );
}
