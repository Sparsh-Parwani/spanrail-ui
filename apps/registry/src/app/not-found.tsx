import type { Metadata } from "next";
import Link from "next/link";

export const metadata: Metadata = { title: "Page not found" };

export default function NotFound() {
  return (
    <div className="shell flex min-h-[60dvh] flex-col items-start justify-center py-16">
      <h1 className="display-h1">
        Page not found<span className="text-spark">.</span>
      </h1>
      <p className="mt-4 text-ink-secondary">It may have moved, or the name is misspelled.</p>
      <Link href="/#cue-sheet" className="btn-primary mt-7 min-h-[46px] px-6">
        Browse components
      </Link>
    </div>
  );
}
