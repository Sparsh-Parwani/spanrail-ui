import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource-variable/big-shoulders-display";
import "@fontsource-variable/schibsted-grotesk";
import "@fontsource-variable/jetbrains-mono";
import { SiteNav } from "@/components/site-nav";
import { REPO_URL, SITE_URL } from "@/lib/site";
import "./globals.css";

const DESCRIPTION = "Eight accessible AI-governance components for shadcn, with an MCP server that validates what coding agents write.";

export const metadata: Metadata = {
  metadataBase: new URL(SITE_URL),
  title: { default: "Spanrail UI", template: "%s · Spanrail UI" },
  description: DESCRIPTION,
  openGraph: { type: "website", siteName: "Spanrail UI", title: "Spanrail UI", description: DESCRIPTION },
  twitter: { card: "summary_large_image", title: "Spanrail UI", description: DESCRIPTION },
};

export default function RootLayout({ children }: { children: React.ReactNode }) {
  return (
    <html lang="en" data-theme="obsidian">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-brand focus:px-3 focus:py-2 focus:text-brand-ink">
          Skip to content
        </a>
        <header className="sticky top-0 z-40 border-b border-line bg-surface">
          <div className="relative mx-auto flex min-h-14 max-w-7xl items-center justify-between gap-3 px-4">
            <Link href="/" className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap font-display text-xl font-extrabold uppercase leading-none tracking-wide sm:text-[22px]">
              <span aria-hidden="true" className="inline-block size-3 rounded-full bg-brand" />
              Spanrail UI
            </Link>
            <div className="flex items-center gap-1">
              <SiteNav />
            </div>
          </div>
        </header>
        <main id="main">{children}</main>
        <footer className="relative z-10 mt-24 border-t border-line bg-canvas">
          <div className="mx-auto flex max-w-7xl flex-wrap items-center justify-between gap-4 px-4 py-8 text-[13px] text-ink-secondary">
            <p>Spanrail UI. MIT licensed. Extracted from Spanrail Cloud.</p>
            <ul className="flex flex-wrap gap-x-2">
              <li>
                <a className="inline-flex min-h-11 items-center px-2 underline" href={REPO_URL} rel="noopener noreferrer">
                  GitHub
                </a>
              </li>
              <li>
                <Link className="inline-flex min-h-11 items-center px-2 underline" href="/llms.txt">
                  llms.txt
                </Link>
              </li>
              <li>
                <Link className="inline-flex min-h-11 items-center px-2 underline" href="/llms-full.txt">
                  llms-full.txt
                </Link>
              </li>
            </ul>
          </div>
        </footer>
      </body>
    </html>
  );
}
