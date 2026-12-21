"use client";

import { useSyncExternalStore } from "react";

const THEMES = [
  { id: "obsidian", label: "Obsidian" },
  { id: "light", label: "Light" },
  { id: "high-contrast", label: "High contrast" },
] as const;

const EVENT = "sr-theme-change";
const subscribe = (cb: () => void) => {
  window.addEventListener(EVENT, cb);
  return () => window.removeEventListener(EVENT, cb);
};
// The inline script in the root layout sets data-theme before paint; the DOM is the source of truth.
const getSnapshot = () => document.documentElement.dataset.theme ?? "obsidian";
const getServerSnapshot = () => "obsidian";

export function ThemeSwitcher() {
  const theme = useSyncExternalStore(subscribe, getSnapshot, getServerSnapshot);

  function choose(id: string) {
    document.documentElement.dataset.theme = id;
    window.dispatchEvent(new Event(EVENT));
    try {
      localStorage.setItem("sr-theme", id);
    } catch {
      /* storage can be blocked; the theme still applies for this page view */
    }
  }

  return (
    <label className="flex items-center gap-2 text-[13px] text-ink-secondary">
      <span className="sr-only sm:not-sr-only">Theme</span>
      <select
        value={theme}
        onChange={(e) => choose(e.target.value)}
        className="min-h-11 rounded-md border border-control bg-subtle px-2 text-base text-ink-primary hover:border-line-hover"
      >
        {THEMES.map((t) => (
          <option key={t.id} value={t.id}>
            {t.label}
          </option>
        ))}
      </select>
    </label>
  );
}
