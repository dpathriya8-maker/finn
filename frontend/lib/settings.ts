import { useMemo, useSyncExternalStore } from "react";
import { useDemoMode } from "@/lib/demo";
import { usePlan } from "@/lib/plan";
import type { AppConfig } from "@/lib/types";

/** Demo mode only: the window a reader sees until they choose one, wide enough for the captured filings (the newest is two weeks old). */
export const DEMO_WINDOW_HOURS = 336;

/**
 * User settings live in localStorage: no accounts, no personal data. Only what the user changed is
 * stored; everything else follows the defaults the pipeline publishes in config.json, so a change of
 * default reaches everyone who never touched that setting.
 */
export type Overrides = {
  windowHours?: number;
  volumeMultiple?: number;
  priceMovePct?: number;
  mutedSymbols?: string[];
  /** category id -> alert on or off, only where the user differs from the default */
  alertCategories?: Record<string, boolean>;
  /** The default lines the reader switched off. Free readers may do this; custom values need Pro. */
  linesOff?: Line[];
};

export type Line = "price" | "volume" | "filings";
const LINES: readonly Line[] = ["price", "volume", "filings"];

export type Settings = {
  windowHours: number;
  /** True when the reader picked a window themselves; false while it is the published default (the Brief may then look further back). */
  windowChosen: boolean;
  volumeMultiple: number;
  priceMovePct: number;
  mutedSymbols: string[];
  /** category id -> whether it pushes an alert */
  alertCategories: Record<string, boolean>;
  /** Whether each of the three default lines is switched on. */
  priceLineOn: boolean;
  volumeLineOn: boolean;
  filingsLineOn: boolean;
};

const KEY = "finn.settings.v1";
const EMPTY = "{}";
const listeners = new Set<() => void>();

// Used until config.json arrives; identical to config/defaults.json.
const FALLBACK = { window_hours: 24, volume_multiple: 2, price_move_pct: 5 };

function readRaw(): string {
  try {
    return window.localStorage.getItem(KEY) ?? EMPTY;
  } catch {
    return EMPTY; // private mode or blocked storage: the app still works on defaults
  }
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  window.addEventListener("storage", callback);
  return () => {
    listeners.delete(callback);
    window.removeEventListener("storage", callback);
  };
}

function num(value: unknown, min: number, max: number): number | undefined {
  return typeof value === "number" && Number.isFinite(value) && value >= min && value <= max ? value : undefined;
}

/** Anything unexpected in storage is ignored, never trusted. */
export function parseOverrides(raw: string): Overrides {
  let data: unknown;
  try {
    data = JSON.parse(raw);
  } catch {
    return {};
  }
  if (typeof data !== "object" || data === null) return {};
  const o = data as Record<string, unknown>;
  const out: Overrides = {};
  const windowHours = num(o.windowHours, 1, 24 * 30);
  const volumeMultiple = num(o.volumeMultiple, 1, 100);
  const priceMovePct = num(o.priceMovePct, 0.1, 100);
  if (windowHours !== undefined) out.windowHours = windowHours;
  if (volumeMultiple !== undefined) out.volumeMultiple = volumeMultiple;
  if (priceMovePct !== undefined) out.priceMovePct = priceMovePct;
  if (Array.isArray(o.mutedSymbols)) out.mutedSymbols = o.mutedSymbols.filter((s): s is string => typeof s === "string");
  if (typeof o.alertCategories === "object" && o.alertCategories !== null) {
    out.alertCategories = Object.fromEntries(
      Object.entries(o.alertCategories).filter((entry): entry is [string, boolean] => typeof entry[1] === "boolean"),
    );
  }
  if (Array.isArray(o.linesOff)) out.linesOff = LINES.filter((l) => (o.linesOff as unknown[]).includes(l));
  return out;
}

/** `pro` false means custom threshold values are not allowed: the published defaults apply whatever is stored. */
export function resolveSettings(overrides: Overrides, config: AppConfig | null, pro = true): Settings {
  const defaults = config?.defaults ?? FALLBACK;
  const alertCategories: Record<string, boolean> = {};
  for (const category of config?.categories ?? []) {
    alertCategories[category.id] = overrides.alertCategories?.[category.id] ?? category.default_alert;
  }
  return {
    windowHours: overrides.windowHours ?? defaults.window_hours,
    windowChosen: overrides.windowHours !== undefined,
    volumeMultiple: pro ? (overrides.volumeMultiple ?? defaults.volume_multiple) : defaults.volume_multiple,
    priceMovePct: pro ? (overrides.priceMovePct ?? defaults.price_move_pct) : defaults.price_move_pct,
    mutedSymbols: overrides.mutedSymbols ?? [],
    alertCategories,
    priceLineOn: !overrides.linesOff?.includes("price"),
    volumeLineOn: !overrides.linesOff?.includes("volume"),
    filingsLineOn: !overrides.linesOff?.includes("filings"),
  };
}

/** Merge a change into storage and tell every component that reads settings. */
export function updateSettings(change: Overrides): void {
  const merged = { ...parseOverrides(readRaw()), ...change };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(merged));
  } catch {
    // storage unavailable: the change is not saved, and the screen simply keeps the old value
  }
  listeners.forEach((listener) => listener());
}

function overridesNow(): Overrides {
  return parseOverrides(readRaw());
}

/** Mute or unmute one company everywhere (Brief and Alerts). */
export function setMuted(symbol: string, muted: boolean): void {
  const symbols = new Set(overridesNow().mutedSymbols ?? []);
  if (muted) symbols.add(symbol);
  else symbols.delete(symbol);
  updateSettings({ mutedSymbols: [...symbols].sort() });
}

/** Turn alerts for a category on or off. Only a difference from the default is stored. */
export function setAlertCategory(id: string, on: boolean, defaultOn: boolean): void {
  const map = { ...(overridesNow().alertCategories ?? {}) };
  if (on === defaultOn) delete map[id];
  else map[id] = on;
  updateSettings({ alertCategories: map });
}

/** Switch one of the three default lines on or off. */
export function setLine(line: Line, on: boolean): void {
  const off = new Set(overridesNow().linesOff ?? []);
  if (on) off.delete(line);
  else off.add(line);
  updateSettings({ linesOff: [...off] });
}

/** Forget every choice and go back to the published defaults. */
export function resetSettings(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    // nothing to remove if storage is unavailable
  }
  listeners.forEach((listener) => listener());
}

export function useSettings(config: AppConfig | null): Settings {
  const raw = useSyncExternalStore(subscribe, readRaw, () => EMPTY);
  const demo = useDemoMode();
  const { pro } = usePlan();
  return useMemo(() => {
    const s = resolveSettings(parseOverrides(raw), config, pro);
    return demo && !s.windowChosen ? { ...s, windowHours: DEMO_WINDOW_HOURS } : s;
  }, [raw, config, demo, pro]);
}
