"use client";

import { setTheme, useTheme, type Theme } from "@/lib/theme";

const THEMES: { id: Theme; label: string }[] = [
  { id: "light", label: "Light" },
  { id: "dark", label: "Dark" },
];

/** Light or dark, as a thumb-sized segmented control. The choice is kept on this phone. */
export function ThemePicker() {
  const theme = useTheme();
  return (
    <div role="radiogroup" aria-label="Theme" className="grid grid-cols-2 gap-1 rounded-full bg-line p-1">
      {THEMES.map((t) => {
        const selected = t.id === theme;
        return (
          <button
            key={t.id}
            type="button"
            role="radio"
            aria-checked={selected}
            onClick={() => setTheme(t.id)}
            className={`min-h-11 rounded-full text-sm font-medium ${selected ? "bg-surface font-semibold text-accent shadow-card" : "text-ink-soft"}`}
          >
            {t.label}
          </button>
        );
      })}
    </div>
  );
}
