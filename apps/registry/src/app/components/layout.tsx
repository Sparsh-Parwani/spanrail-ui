import Link from "next/link";
import { catalog } from "@spanrail/catalog";

export default function DocsLayout({ children }: { children: React.ReactNode }) {
  return (
    <div className="mx-auto flex max-w-[1080px]">
      <nav aria-label="Components" className="sticky top-(--nav-h) hidden h-[calc(100dvh-var(--nav-h))] w-64 shrink-0 overflow-y-auto border-r border-line p-3 lg:block">
        <ol className="space-y-0.5 text-[14px]">
          {catalog.map((c, i) => (
            <li key={c.name}>
              <Link href={`/components/${c.name}`} className="flex min-h-11 items-center gap-3 rounded-full px-3 text-ink-secondary hover:bg-subtle hover:text-ink-primary">
                <span className="w-5 font-mono text-[12px] text-ink-muted">{String(i + 1).padStart(2, "0")}</span>
                {c.title}
              </Link>
            </li>
          ))}
        </ol>
      </nav>
      <div className="min-w-0 flex-1 px-4 py-8 lg:px-10">{children}</div>
    </div>
  );
}
