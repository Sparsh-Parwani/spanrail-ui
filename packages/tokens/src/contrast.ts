import { parse, wcagContrast, type Color } from "culori";
import tokens from "../tokens.json" with { type: "json" };

export type ThemeName = keyof typeof tokens.themes;
export const THEMES = Object.keys(tokens.themes) as ThemeName[];
export type TokenName = keyof (typeof tokens.themes)["obsidian"];

export interface Pair {
  fg: string;
  bg: string;
  min: number;
  kind: "text" | "ui";
}

export const PAIRS = tokens.pairs as Pair[];

export function tokenValue(theme: ThemeName, name: string): string {
  const value = (tokens.themes[theme] as Record<string, string>)[name];
  if (!value) throw new Error(`Unknown token "${name}" in theme "${theme}"`);
  return value;
}

function opaque(color: Color | undefined, label: string): Color {
  if (!color) throw new Error(`Unparseable color: ${label}`);
  return color;
}

/** WCAG 2.x contrast ratio of two CSS colors or token names, rounded to 2dp. */
export function contrastRatio(fg: string, bg: string, theme: ThemeName): number {
  const resolve = (v: string) => {
    const raw = (tokens.themes[theme] as Record<string, string>)[v] ?? v;
    return opaque(parse(raw), v);
  };
  return Math.round(wcagContrast(resolve(fg), resolve(bg)) * 100) / 100;
}

export interface PairResult extends Pair {
  theme: ThemeName;
  ratio: number;
  pass: boolean;
}

export function evaluatePairs(): PairResult[] {
  return THEMES.flatMap((theme) =>
    PAIRS.map((p) => {
      const ratio = contrastRatio(p.fg, p.bg, theme);
      return { ...p, theme, ratio, pass: ratio >= p.min };
    }),
  );
}
