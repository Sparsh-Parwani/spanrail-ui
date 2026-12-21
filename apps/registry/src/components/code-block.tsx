import { CopyButton } from "./copy-button";

/** `wrap` is for one-line commands: on narrow screens they wrap instead of hiding the end of what you copy. */
export function CodeBlock({ code, label, wrap = false }: { code: string; label: string; wrap?: boolean }) {
  return (
    <div className="rounded-2xl border border-line bg-canvas">
      <div className="flex items-center justify-between border-b border-line pl-3">
        <span className="text-[12px] text-ink-secondary">{label}</span>
        <CopyButton text={code} />
      </div>
      <pre tabIndex={0} aria-label={label} className={`p-3 font-mono text-[12.5px] leading-relaxed text-ink-primary ${wrap ? "whitespace-pre-wrap [overflow-wrap:anywhere]" : "overflow-x-auto"}`}>
        <code>{code}</code>
      </pre>
    </div>
  );
}
