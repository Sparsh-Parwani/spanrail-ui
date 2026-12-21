import Link from "next/link";
import { AUTHOR_NAME, PORTFOLIO_URL, REPO_URL } from "@/lib/site";

const link = "inline-flex min-h-11 items-center rounded-full px-3 text-[14px] text-ink-secondary hover:bg-subtle hover:text-ink-primary";

/** The footer rises into place as it scrolls into view (CSS scroll-driven, compositor-only). Static where unsupported or under reduced motion. */
export function SiteFooter() {
  return (
    <footer className="site-footer relative z-10 mt-24 px-3 pb-3">
      <div className="mx-auto max-w-7xl rounded-[28px] bg-surface p-6 ring-1 ring-line [box-shadow:inset_0_1px_0_rgba(255,255,255,0.06)] sm:p-10">
        <div className="flex flex-col gap-8 md:flex-row md:items-end md:justify-between">
          <div className="space-y-3">
            <p className="text-[14px] text-ink-secondary">Made by</p>
            <a
              href={PORTFOLIO_URL}
              target="_blank"
              rel="noopener noreferrer"
              className="group inline-flex min-h-11 items-center gap-3 text-4xl font-semibold leading-none tracking-tight hover:text-brand-text sm:text-6xl"
            >
              {AUTHOR_NAME}
              <span aria-hidden="true" className="text-brand-text transition-transform group-hover:-translate-y-1 group-hover:translate-x-1">
                ↗
              </span>
              <span className="sr-only">(portfolio, opens in a new tab)</span>
            </a>
          </div>
          <ul className="flex flex-wrap gap-1">
            <li>
              <a className={link} href={REPO_URL} rel="noopener noreferrer">
                GitHub
              </a>
            </li>
            <li>
              <Link className={link} href="/llms.txt">
                llms.txt
              </Link>
            </li>
            <li>
              <Link className={link} href="/llms-full.txt">
                llms-full.txt
              </Link>
            </li>
            <li>
              <Link className={link} href="/#agents">
                For agents
              </Link>
            </li>
          </ul>
        </div>
        <p className="mt-8 border-t border-line pt-5 text-[13px] text-ink-secondary">
          Spanrail UI is MIT licensed and extracted from Spanrail Cloud. Motion uses GSAP under its standard no-charge license.
        </p>
      </div>
    </footer>
  );
}
