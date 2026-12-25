import Link from "next/link";
import { catalog } from "@spanrail/catalog";
import { SpanrailMark } from "@/components/spanrail-mark";
import SplitText from "@/components/vendor/react-bits/split-text";
import { AUTHOR_NAME, CLOUD_REPO_URL, PORTFOLIO_URL, REPO_URL, SPANRAIL_URL } from "@/lib/site";

const COLUMNS = [
  { title: "Components", wide: true, links: catalog.map((c) => ({ label: c.title, href: `/components/${c.name}` })) },
  {
    title: "Agents",
    links: [
      { label: "MCP server", href: "/#agents" },
      { label: "llms.txt", href: "/llms.txt" },
      { label: "llms-full.txt", href: "/llms-full.txt" },
    ],
  },
  {
    title: "Project",
    links: [
      { label: "GitHub", href: REPO_URL },
      { label: "Spanrail", href: SPANRAIL_URL },
      { label: "Spanrail Cloud", href: CLOUD_REPO_URL },
      { label: "MIT license", href: `${REPO_URL}/blob/main/LICENSE` },
    ],
  },
];

const link = "inline-flex min-h-11 items-center text-[14px] text-ink-secondary hover:text-ink-primary pointer-fine:min-h-8";

/** Link columns as on the Spanrail site, then the name at full width. On the home page the background threads gather behind it. */
export function SiteFooter() {
  return (
    <footer className="relative z-10 mt-20 overflow-clip border-t border-line pt-12 md:mt-28 md:pt-16">
      <div className="shell">
        <div className="grid gap-10 lg:grid-cols-12 lg:gap-8">
          <div className="sm:max-lg:flex sm:max-lg:items-end sm:max-lg:justify-between lg:col-span-4">
            <SpanrailMark className="size-9" />
            <div className="mt-5 sm:max-lg:mt-0">
              <p className="text-[14px] text-ink-secondary">Made by</p>
              <a
                href={PORTFOLIO_URL}
                target="_blank"
                rel="noopener noreferrer"
                className="group inline-flex min-h-11 items-center gap-2 text-[1.375rem] font-medium tracking-[-0.02em] hover:text-brand-text"
              >
                {AUTHOR_NAME}
                <span aria-hidden="true" className="text-brand-text transition-transform group-hover:translate-x-0.5 group-hover:-translate-y-0.5">
                  ↗
                </span>
                <span className="sr-only">(portfolio, opens in a new tab)</span>
              </a>
            </div>
          </div>
          <nav aria-label="Footer" className="grid grid-cols-2 gap-x-6 gap-y-8 sm:grid-cols-4 lg:col-span-8">
            {COLUMNS.map((col) => (
              <div key={col.title} className={col.wide ? "col-span-2" : undefined}>
                <h2 className="text-[14px] font-medium">{col.title}</h2>
                <ul className={`mt-2 ${col.wide ? "grid grid-cols-2 gap-x-6" : ""}`}>
                  {col.links.map((l) => (
                    <li key={l.label}>
                      <Link href={l.href} prefetch={false} rel={l.href.startsWith("http") ? "noopener noreferrer" : undefined} className={link}>
                        {l.label}
                      </Link>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
        </div>

        <div data-finale="" className="@container relative isolate mt-10 md:mt-14">
          <div aria-hidden="true" className="threads-finale" />
          <SplitText text="Spanrail UI." accentLast className="text-[20.8cqi]" />
        </div>
      </div>
      {/* Solid, so the threads never run through the small print. */}
      <div className="mt-4 border-t border-line bg-canvas">
        <p className="shell py-5 text-[13px] text-ink-secondary">MIT licensed. Motion uses GSAP under its standard no-charge license.</p>
      </div>
    </footer>
  );
}
