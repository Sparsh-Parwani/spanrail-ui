import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { catalog, findComponent, installCommand } from "@spanrail/catalog";
import { propRows } from "@spanrail/catalog/llms";
import { CodeBlock } from "@/components/code-block";
import { Demo } from "@/demos";

export const dynamicParams = false;

export function generateStaticParams() {
  return catalog.map((c) => ({ name: c.name }));
}

export async function generateMetadata({ params }: { params: Promise<{ name: string }> }): Promise<Metadata> {
  const meta = findComponent((await params).name);
  return meta ? { title: meta.title, description: meta.purpose } : {};
}

const th = "px-3 py-2 text-left text-[12px] font-medium text-ink-secondary";

export default async function ComponentPage({ params }: { params: Promise<{ name: string }> }) {
  const meta = findComponent((await params).name);
  if (!meta) notFound();
  const rows = propRows(meta.name);

  return (
    <article className="max-w-3xl space-y-10">
      <header className="space-y-3">
        <p className="font-mono text-[13px] text-ink-secondary">Cue {String(catalog.findIndex((c) => c.name === meta.name) + 1).padStart(2, "0")} of {String(catalog.length).padStart(2, "0")}</p>
        <h1 className="display-h1">{meta.title}</h1>
        <p className="text-ink-secondary">{meta.purpose}</p>
      </header>

      <section aria-labelledby="demo" className="space-y-3">
        <h2 id="demo" className="text-2xl font-medium tracking-[-0.02em]">
          Live demo
        </h2>
        <div className="card p-4">
          <Demo name={meta.name} />
        </div>
      </section>

      <section aria-labelledby="install" className="space-y-3">
        <h2 id="install" className="text-2xl font-medium tracking-[-0.02em]">
          Install
        </h2>
        <CodeBlock label="Terminal" code={installCommand(meta.name)} />
      </section>

      <section aria-labelledby="usage" className="space-y-3">
        <h2 id="usage" className="text-2xl font-medium tracking-[-0.02em]">
          Usage
        </h2>
        {meta.examples.valid.map((e) => (
          <CodeBlock key={e.title} label={e.title} code={e.code} />
        ))}
        <div className="grid gap-4 sm:grid-cols-2">
          <div>
            <h3 className="text-[13px] font-semibold">Use when</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-[13px] text-ink-secondary">
              {meta.whenToUse.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
          <div>
            <h3 className="text-[13px] font-semibold">Do not use when</h3>
            <ul className="mt-1 list-disc space-y-1 pl-5 text-[13px] text-ink-secondary">
              {meta.whenNotToUse.map((x) => (
                <li key={x}>{x}</li>
              ))}
            </ul>
          </div>
        </div>
      </section>

      <section aria-labelledby="props" className="space-y-3">
        <h2 id="props" className="text-2xl font-medium tracking-[-0.02em]">
          Props
        </h2>
        <div role="region" aria-label="Props table" tabIndex={0} className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full text-[13px]">
            <caption className="sr-only">{meta.title} props, generated from its contract</caption>
            <thead className="border-b border-line bg-subtle">
              <tr>
                <th scope="col" className={th}>Prop</th>
                <th scope="col" className={th}>Type</th>
                <th scope="col" className={`${th} max-sm:hidden`}>Required</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {rows.map((r) => (
                <tr key={r.name}>
                  {/* Phones have no room for the last column, so optional props carry TypeScript's question mark there. */}
                  <th scope="row" className="px-3 py-2 text-left font-mono font-medium">
                    {r.name}
                    <span className="sm:hidden">{r.required ? <span className="sr-only"> (required)</span> : "?"}</span>
                  </th>
                  <td className="px-3 py-2 font-mono text-ink-secondary max-sm:[overflow-wrap:anywhere]">{r.type}</td>
                  <td className="px-3 py-2 max-sm:hidden">{r.required ? "Yes" : "No"}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="a11y" className="space-y-3">
        <h2 id="a11y" className="text-2xl font-medium tracking-[-0.02em]">
          Accessibility
        </h2>
        <p className="text-[13px] text-ink-secondary">{meta.a11y.pattern}</p>
        <p className="text-[13px] text-ink-secondary">{meta.a11y.focus}</p>
        <div role="region" aria-label="Keyboard interaction table" tabIndex={0} className="overflow-x-auto rounded-2xl border border-line">
          <table className="w-full text-[13px]">
            <caption className="sr-only">Keyboard interaction</caption>
            <thead className="border-b border-line bg-subtle">
              <tr>
                <th scope="col" className={th}>Keys</th>
                <th scope="col" className={th}>Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-line">
              {meta.a11y.keyboard.map((k) => (
                <tr key={k.keys}>
                  <th scope="row" className="px-3 py-2 text-left font-mono font-medium">{k.keys}</th>
                  <td className="px-3 py-2 text-ink-secondary">{k.action}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </section>

      <section aria-labelledby="mistakes" className="space-y-3">
        <h2 id="mistakes" className="text-2xl font-medium tracking-[-0.02em]">
          Common mistakes
        </h2>
        <ul className="space-y-3">
          {meta.examples.invalid.map((e) => (
            <li key={e.code} className="space-y-1">
              <code className="block overflow-x-auto rounded bg-canvas p-2 font-mono text-[12px]">{e.code}</code>
              <p className="text-[13px] text-ink-secondary">{e.why}</p>
            </li>
          ))}
        </ul>
      </section>
    </article>
  );
}
