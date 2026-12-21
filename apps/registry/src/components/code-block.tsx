import { CopyButton } from "./copy-button";

export function CodeBlock({ code, label }: { code: string; label: string }) {
  return (
    <div className="rounded-lg border border-line bg-canvas">
      <div className="flex items-center justify-between border-b border-line pl-3">
        <span className="text-[12px] text-ink-secondary">{label}</span>
        <CopyButton text={code} />
      </div>
      <pre tabIndex={0} aria-label={label} className="overflow-x-auto p-3 font-mono text-[12.5px] leading-relaxed text-ink-primary">
        <code>{code}</code>
      </pre>
    </div>
  );
}
