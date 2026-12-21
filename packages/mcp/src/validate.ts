import ts from "typescript";
import { catalog, type ComponentMeta } from "@spanrail/catalog";
import { MAX_CODE_CHARS } from "./limits";
import { closest, ToolError } from "./tools";

export type Severity = "error" | "warning";
export interface Issue {
  severity: Severity;
  rule: string;
  message: string;
  line: number;
  column: number;
  fix?: string;
}

export { MAX_CODE_CHARS };
/** Longest class-like token the rule regexes will inspect. Longer runs are not real utility classes. */
const MAX_TOKEN_CHARS = 128;
/** Upper bound on issues returned, so one request cannot produce megabytes of output. */
export const MAX_ISSUES = 200;
/** Total string-literal characters scanned per call. */
const MAX_SCAN_CHARS = MAX_CODE_CHARS;

const byComponent = new Map(catalog.map((c) => [c.component, c]));

type Lit = { ok: true; value: unknown } | { ok: false };
const ok = (value: unknown): Lit => ({ ok: true, value });
const NO: Lit = { ok: false };

/** Evaluates only fully static expressions. Anything dynamic is "unknown", never a failure. */
export function evalLiteral(n: ts.Node): Lit {
  if (ts.isStringLiteral(n) || ts.isNoSubstitutionTemplateLiteral(n)) return ok(n.text);
  if (ts.isNumericLiteral(n)) return ok(Number(n.text));
  if (n.kind === ts.SyntaxKind.TrueKeyword) return ok(true);
  if (n.kind === ts.SyntaxKind.FalseKeyword) return ok(false);
  if (n.kind === ts.SyntaxKind.NullKeyword) return ok(null);
  if (ts.isPrefixUnaryExpression(n) && n.operator === ts.SyntaxKind.MinusToken && ts.isNumericLiteral(n.operand)) return ok(-Number(n.operand.text));
  if (ts.isParenthesizedExpression(n) || ts.isAsExpression(n) || ts.isSatisfiesExpression(n)) return evalLiteral(n.expression);
  if (ts.isArrayLiteralExpression(n)) {
    const out: unknown[] = [];
    for (const el of n.elements) {
      const r = evalLiteral(el);
      if (!r.ok) return NO;
      out.push(r.value);
    }
    return ok(out);
  }
  if (ts.isObjectLiteralExpression(n)) {
    const out: Record<string, unknown> = {};
    for (const p of n.properties) {
      if (!ts.isPropertyAssignment(p) || !(ts.isIdentifier(p.name) || ts.isStringLiteral(p.name))) return NO;
      const r = evalLiteral(p.initializer);
      if (!r.ok) return NO;
      out[p.name.text] = r.value;
    }
    return ok(out);
  }
  return NO;
}

const PALETTE = "red|orange|amber|yellow|lime|green|emerald|teal|cyan|sky|blue|indigo|violet|purple|fuchsia|pink|rose|slate|gray|zinc|neutral|stone";
const COLOR_PREFIX = "bg|text|border|ring|fill|stroke|outline|divide|from|to|via|decoration|accent|caret|shadow";
const RULES: { rule: string; re: RegExp; message: (m: string) => string; fix: string }[] = [
  {
    rule: "no-arbitrary-color",
    re: new RegExp(`(?<![\\w-])(?:[\\w-]+:)*(?:${COLOR_PREFIX})-\\[(?:color:)?(?:#|rgb|hsl|oklch|oklab|lab|lch|hwb)[^\\]]*\\]`, "g"),
    message: (m) => `Hard-coded color "${m}". Colors must come from tokens.`,
    fix: "Use a token utility such as bg-surface, bg-subtle, text-ink-primary, text-ink-secondary, border-line, text-pass, text-fail, text-spark. Call get_tokens for the list.",
  },
  {
    rule: "no-palette-color",
    re: new RegExp(`(?<![\\w-])(?:[\\w-]+:)*(?:${COLOR_PREFIX})-(?:${PALETTE})-\\d{2,3}(?:/\\d+)?(?![\\w-])`, "g"),
    message: (m) => `Tailwind palette color "${m}" bypasses the theme, so it will not follow light or high-contrast.`,
    fix: "Map to a token: green→pass, red→fail, amber/orange→spark, purple/violet→edited, cyan/blue→brand, gray/slate→ink-secondary, bg-surface or bg-subtle for backgrounds.",
  },
  {
    rule: "no-raw-black-white",
    re: /(?<![\w-])(?:[\w-]+:)*(?:bg|text|border)-(?:white|black)(?![\w-])/g,
    message: (m) => `"${m}" ignores the theme.`,
    fix: "Use text-ink-primary on bg-canvas / bg-surface, or text-brand-ink on a brand background.",
  },
  {
    rule: "no-outline-none",
    re: /(?<![\w-])(?:[\w-]+:)*outline-none(?![\w-])/g,
    message: () => "outline-none removes the focus indicator (WCAG 2.4.7, 2.4.13).",
    fix: "Keep the default ring, or use focus-visible:outline-2 focus-visible:outline-focus focus-visible:outline-offset-2.",
  },
];
const COLOR_VALUE = /^(?:#(?:[0-9a-f]{3,4}|[0-9a-f]{6}|[0-9a-f]{8})|(?:rgb|hsl|hwb|lab|lch|oklab|oklch)a?\()/i;

function suggestUtilityNote() {
  return "Call get_tokens for valid color utilities.";
}

export interface UsageReport {
  valid: boolean;
  componentsFound: string[];
  errors: number;
  warnings: number;
  issues: Issue[];
  /** True when the issue list was cut at MAX_ISSUES. */
  truncated?: boolean;
}

export function validateUsage(code: string): UsageReport {
  try {
    return analyze(code);
  } catch (e) {
    // Pathologically nested input overflows the parser's recursion. Report it as a caller error, not an internal one.
    if (e instanceof RangeError) throw new ToolError("Snippet is nested too deeply to analyse.");
    throw e;
  }
}

function analyze(code: string): UsageReport {
  const sf = ts.createSourceFile("snippet.tsx", code, ts.ScriptTarget.Latest, true, ts.ScriptKind.TSX);
  const issues: Issue[] = [];
  const found = new Set<string>();
  let scanned = 0;

  const at = (node: ts.Node) => {
    const { line, character } = sf.getLineAndCharacterOfPosition(node.getStart(sf));
    return { line: line + 1, column: character + 1 };
  };
  const add = (node: ts.Node, severity: Severity, rule: string, message: string, fix?: string) => issues.push({ severity, rule, message, ...at(node), ...(fix ? { fix } : {}) });

  const attrName = (a: ts.JsxAttribute) => (ts.isIdentifier(a.name) ? a.name.text : a.name.getText(sf));
  const attrValue = (a: ts.JsxAttribute): Lit => {
    const init = a.initializer;
    if (!init) return ok(true);
    if (ts.isStringLiteral(init)) return ok(init.text);
    if (ts.isJsxExpression(init) && init.expression) return evalLiteral(init.expression);
    return NO;
  };
  const hasAttr = (attrs: ts.JsxAttributes, ...names: string[]) =>
    attrs.properties.some((p) => ts.isJsxAttribute(p) && names.includes(attrName(p)));
  const hasText = (children: ts.NodeArray<ts.JsxChild>): boolean =>
    children.some((c) => {
      if (ts.isJsxText(c)) return c.text.trim().length > 0;
      if (ts.isJsxExpression(c)) return true;
      if (ts.isJsxElement(c)) return hasText(c.children);
      if (ts.isJsxFragment(c)) return hasText(c.children);
      return false;
    });

  function checkComponent(node: ts.JsxOpeningElement | ts.JsxSelfClosingElement, meta: ComponentMeta) {
    const shape = meta.props.shape as Record<string, { safeParse: (v: unknown) => { success: boolean; error?: { issues: { path: PropertyKey[]; message: string }[] } } }>;
    const known = new Set([...Object.keys(shape), ...meta.callbacks, "key"]);
    const provided = new Set<string>();
    let spread = false;

    for (const p of node.attributes.properties) {
      if (ts.isJsxSpreadAttribute(p)) {
        spread = true;
        continue;
      }
      const name = attrName(p);
      provided.add(name);
      if (name === "asChild") continue; // reported by the global rule
      if (!known.has(name)) {
        const near = closest(name, [...known]);
        add(p, "error", "unknown-prop", `<${meta.component}> has no prop "${name}".`, near.length ? `Did you mean ${near.map((n) => `"${n}"`).join(" or ")}? Call get_component for the full list.` : "Call get_component for the full prop list.");
        continue;
      }
      const schema = shape[name];
      if (!schema) continue;
      const lit = attrValue(p);
      if (!lit.ok) continue;
      const r = schema.safeParse(lit.value);
      if (!r.success) {
        const issue = r.error?.issues[0];
        const where = issue && issue.path.length ? ` at ${issue.path.join(".")}` : "";
        add(p, "error", "invalid-prop", `<${meta.component}> prop "${name}" is invalid${where}: ${issue?.message ?? "wrong type"}.`, "Call get_component for the accepted values.");
      }
    }

    if (!spread) {
      for (const [name, schema] of Object.entries(shape)) {
        if (!provided.has(name) && !schema.safeParse(undefined).success) add(node, "error", "missing-prop", `<${meta.component}> requires prop "${name}".`);
      }
      const optional = new Set(meta.optionalCallbacks ?? []);
      for (const cb of meta.callbacks) {
        if (!provided.has(cb) && !optional.has(cb)) add(node, "error", "missing-callback", `<${meta.component}> requires callback "${cb}".`);
      }
    }
  }

  function visit(node: ts.Node) {
    if (ts.isJsxOpeningElement(node) || ts.isJsxSelfClosingElement(node)) {
      const tag = node.tagName.getText(sf);
      const meta = byComponent.get(tag);
      if (meta) {
        found.add(tag);
        checkComponent(node, meta);
      }

      for (const p of node.attributes.properties) {
        if (ts.isJsxAttribute(p) && attrName(p) === "asChild") {
          add(p, "error", "no-aschild", "asChild is a Radix pattern. This system uses Base UI.", "Use the render prop: render={<a href=\"...\" />}.");
        }
      }

      if (tag === "img" && !hasAttr(node.attributes, "alt")) add(node, "error", "img-alt", "<img> needs an alt attribute (use alt=\"\" for decorative images).");
      if ((tag === "div" || tag === "span") && hasAttr(node.attributes, "onClick") && !hasAttr(node.attributes, "role")) {
        add(node, "error", "click-on-non-interactive", `<${tag}> with onClick is not keyboard accessible.`, "Use a <button type=\"button\"> (or role + tabIndex + key handlers).");
      }
      if (tag === "button" && !hasAttr(node.attributes, "aria-label", "aria-labelledby", "title")) {
        const parent = node.parent;
        const iconOnly = ts.isJsxSelfClosingElement(node) || (ts.isJsxElement(parent) && !hasText(parent.children));
        if (iconOnly) add(node, "error", "button-name", "<button> has no accessible name.", "Add visible text or aria-label.");
      }
    }

    // Class strings, style colors
    if (ts.isStringLiteral(node) || ts.isNoSubstitutionTemplateLiteral(node) || ts.isTemplateHead(node) || ts.isTemplateMiddle(node) || ts.isTemplateTail(node)) {
      const text = node.text;
      // Rules run per whitespace-separated token, and over-long tokens are skipped: the shared
      // prefix of the rule regexes backtracks quadratically on a single huge run like "a:a:a:...".
      for (const token of text.split(/\s+/)) {
        if (token.length === 0 || token.length > MAX_TOKEN_CHARS) continue;
        scanned += token.length;
        if (scanned > MAX_SCAN_CHARS || issues.length >= MAX_ISSUES) break;
        for (const r of RULES) {
          for (const m of token.matchAll(r.re)) add(node, "error", r.rule, r.message(m[0]), `${r.fix} ${r.rule.includes("color") || r.rule === "no-raw-black-white" ? suggestUtilityNote() : ""}`.trim());
        }
      }
      if (COLOR_VALUE.test(text.trim())) add(node, "error", "no-hardcoded-color", `Hard-coded color value "${text.trim()}".`, "Use var(--token) or a token utility. Call get_tokens for the list.");
    }
    ts.forEachChild(node, visit);
  }
  visit(sf);

  issues.sort((a, b) => a.line - b.line || a.column - b.column);
  if (found.size === 0) {
    issues.push({ severity: "warning", rule: "no-components", message: "No Spanrail components were found in this snippet. Component names are PascalCase, e.g. <ApprovalGate>.", line: 1, column: 1 });
  }
  const truncated = issues.length > MAX_ISSUES;
  if (truncated) issues.length = MAX_ISSUES;
  const errors = issues.filter((i) => i.severity === "error").length;
  return { valid: errors === 0, componentsFound: [...found], errors, warnings: issues.length - errors, issues, ...(truncated ? { truncated } : {}) };
}
