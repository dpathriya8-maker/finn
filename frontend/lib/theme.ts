import { useSyncExternalStore } from "react";
import { BAR_COLOUR, THEME_KEY, type Theme } from "@/lib/themeBoot";

export type { Theme };

/**
 * Light or dark. Light is the default; a first visit follows the device's setting; the switch under You is remembered in this
 * browser. The colours themselves live in app/globals.css under `data-theme` on <html>.
 */
const listeners = new Set<() => void>();

export function resolveTheme(stored: string | null, systemDark: boolean): Theme {
  return stored === "light" || stored === "dark" ? stored : systemDark ? "dark" : "light";
}

function stored(): string | null {
  try {
    return window.localStorage.getItem(THEME_KEY);
  } catch {
    return null; // blocked storage: follow the device
  }
}

function current(): Theme {
  return resolveTheme(stored(), window.matchMedia("(prefers-color-scheme: dark)").matches);
}

function paint(theme: Theme): void {
  document.documentElement.setAttribute("data-theme", theme);
  document.querySelectorAll('meta[name="theme-color"]').forEach((meta) => meta.setAttribute("content", BAR_COLOUR[theme]));
}

/** Put the right theme on the page and keep following the device while the reader has not chosen. */
export function watchTheme(): () => void {
  const media = window.matchMedia("(prefers-color-scheme: dark)");
  const apply = () => {
    paint(current());
    listeners.forEach((listener) => listener());
  };
  apply();
  media.addEventListener("change", apply);
  window.addEventListener("storage", apply);
  return () => {
    media.removeEventListener("change", apply);
    window.removeEventListener("storage", apply);
  };
}

export function setTheme(theme: Theme): void {
  try {
    window.localStorage.setItem(THEME_KEY, theme);
  } catch {
    // not kept: it lasts until the page is reloaded
  }
  paint(theme);
  listeners.forEach((listener) => listener());
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => {
    listeners.delete(callback);
  };
}

/** The theme on the page now. "light" on the server and on first paint. */
export function useTheme(): Theme {
  return useSyncExternalStore(
    subscribe,
    () => (document.documentElement.getAttribute("data-theme") === "dark" ? "dark" : "light"),
    () => "light",
  );
}
