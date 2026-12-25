import { CopyButton } from "./copy-button";

/** Words stay whole when a line wraps, so a package name never breaks at its hyphen. */
const whole = (code: string) =>
  code.split(/(\s+)/).map((part, i) =>
    i % 2 || !part ? (
      part
    ) : (
      <span key={i} className="inline-block max-w-full">
        {part}
      </span>
    ),
  );

/**
 * `wrap` is for one-line commands: on narrow screens they wrap instead of hiding the end of what you copy.
 * `reserve` is the longest code the block will ever show. It holds that much room, so the block never changes size.
 */
export function CodeBlock({ code, label, wrap = false, reserve }: { code: string; label: string; wrap?: boolean; reserve?: string }) {
  return (
    <div className="min-w-0 rounded-2xl border border-line bg-canvas [box-shadow:var(--shadow-card)]">
      <div className="flex items-center justify-between border-b border-line py-1 pr-1 pl-3">
        <span className="text-[12px] text-ink-secondary">{label}</span>
        <CopyButton text={code} />
      </div>
      <pre tabIndex={0} aria-label={label} className={`p-3 font-mono text-[12.5px] leading-relaxed text-ink-primary ${wrap ? "whitespace-pre-wrap [overflow-wrap:anywhere]" : "overflow-x-auto"} ${reserve ? "grid *:min-w-0 *:[grid-area:1/1]" : ""}`}>
        <code>{wrap ? whole(code) : code}</code>
        {reserve ? (
          <span aria-hidden="true" className="invisible">
            {wrap ? whole(reserve) : reserve}
          </span>
        ) : null}
      </pre>
    </div>
  );
}
