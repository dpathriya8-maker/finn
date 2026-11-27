"use client";

import { useSyncExternalStore } from "react";

/**
 * Free vs Pro, as a demo: Pro is a local flag in this browser. No account, no payment. The upgrade sheet opens when a Free reader
 * adds an 11th stock or edits an alert line.
 */
export const FREE_STOCK_LIMIT = 10;

const KEY = "finn.plan.v1";
// The two stores that decide how many stocks a reader has (lib/invested.ts and lib/follow.ts). Read raw here so this file imports nothing.
const HOLDINGS_KEY = "finn.holdings.v2";
const FOLLOW_KEY = "finn.follow.v1";

type State = { pro: boolean; sheet: boolean; reason: "stocks" | "lines" | "plans"; toast: string | null };

const listeners = new Set<() => void>();
let state: State = { pro: false, sheet: false, reason: "plans", toast: null };
let loaded = false;
let toastTimer: ReturnType<typeof setTimeout> | undefined;

function load(): void {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  try {
    state = { ...state, pro: window.localStorage.getItem(KEY) === "pro" };
  } catch {
    /* blocked storage: Free for this page view */
  }
}

function set(next: Partial<State>): void {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

const SERVER: State = { pro: false, sheet: false, reason: "plans", toast: null };

export function usePlan(): State {
  return useSyncExternalStore(
    subscribe,
    () => {
      load();
      return state;
    },
    () => SERVER,
  );
}

function save(pro: boolean): void {
  try {
    if (pro) window.localStorage.setItem(KEY, "pro");
    else window.localStorage.removeItem(KEY);
  } catch {
    /* storage unavailable: the flag lasts for this page view */
  }
}

export function isPro(): boolean {
  load();
  return state.pro;
}

export function openUpgrade(reason: State["reason"]): void {
  load();
  set({ sheet: true, reason });
}

export function closeUpgrade(): void {
  set({ sheet: false });
}

function showToast(message: string): void {
  clearTimeout(toastTimer);
  set({ toast: message });
  toastTimer = setTimeout(() => set({ toast: null }), 3500);
}

export function startPro(): void {
  save(true);
  set({ pro: true, sheet: false });
  showToast("Demo — no payment taken");
}

export function backToFree(): void {
  save(false);
  set({ pro: false });
}

/** Editing an alert line needs Pro. Free readers get the plans sheet instead. True means go ahead. */
export function requirePro(): boolean {
  load();
  if (state.pro) return true;
  openUpgrade("lines");
  return false;
}

/** The distinct stocks a reader has added: held with an amount of their own, or followed. Sample holdings do not count. */
export function stockSymbols(): Set<string> {
  const out = new Set<string>();
  try {
    const holdings: unknown = JSON.parse(window.localStorage.getItem(HOLDINGS_KEY) ?? "{}");
    if (holdings && typeof holdings === "object") {
      for (const [symbol, h] of Object.entries(holdings as Record<string, { amount?: unknown; sample?: unknown }>)) {
        if (!h?.sample && typeof h?.amount === "number" && h.amount > 0) out.add(symbol);
      }
    }
    const follow: unknown = JSON.parse(window.localStorage.getItem(FOLLOW_KEY) ?? "{}");
    const companies = (follow as { companies?: unknown } | null)?.companies;
    if (Array.isArray(companies)) for (const c of companies) if (typeof c === "string") out.add(c);
  } catch {
    /* unreadable storage: count what we have */
  }
  return out;
}

/** Adding this stock: fine for Pro, or a Free reader under the limit, or a stock they already have. Otherwise the sheet opens and this is false. */
export function canAddStock(symbol: string): boolean {
  load();
  if (state.pro) return true;
  const have = stockSymbols();
  if (have.has(symbol) || have.size < FREE_STOCK_LIMIT) return true;
  openUpgrade("stocks");
  return false;
}
