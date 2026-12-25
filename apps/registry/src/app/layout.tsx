import type { Metadata } from "next";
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
    <html lang="en" data-theme="obsidian" data-scroll-behavior="smooth">
      <body>
        <a href="#main" className="sr-only focus:not-sr-only focus:absolute focus:left-2 focus:top-2 focus:z-50 focus:rounded-md focus:bg-brand focus:px-3 focus:py-2 focus:text-brand-ink">
          Skip to content
        </a>
        <SiteNav />
        <main id="main">{children}</main>
        <SiteFooter />
      </body>
    </html>
  );
}
