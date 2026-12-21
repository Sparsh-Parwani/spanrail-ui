import type { Metadata } from "next";
import Link from "next/link";
import "@fontsource-variable/plus-jakarta-sans";
import "@fontsource-variable/jetbrains-mono";
import { SiteFooter } from "@/components/site-footer";
import { SiteNav } from "@/components/site-nav";
import { SITE_URL } from "@/lib/site";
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
        <header className="sticky top-0 z-40 h-14 bg-canvas px-3 py-1">
          <div className="mx-auto flex h-12 max-w-7xl items-center justify-between gap-3 rounded-full bg-surface pl-5 pr-1 ring-1 ring-line [box-shadow:inset_0_1px_0_rgba(255,255,255,0.06)]">
            <Link href="/" className="inline-flex min-h-11 items-center gap-2 whitespace-nowrap text-lg font-semibold leading-none tracking-tight">
              <span aria-hidden="true" className="inline-block size-3 rounded-full bg-brand" />
              Spanrail UI
            </Link>
            <SiteNav />
          </div>
        </header>
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
