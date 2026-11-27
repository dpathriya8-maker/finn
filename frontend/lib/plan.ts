"use client";

import { useSyncExternalStore } from "react";

/**
 * Free vs Pro, as a demo: Pro is a local flag in this browser. No account, no payment.
 * Free: 10 invested stocks and, separately, 10 follows; the 3 default lines can be switched on or off and filing types chosen.
 * Pro: unlimited, custom line values (for example ±3% or 1.5×) and instant alerts. The upgrade sheet opens when a Free reader
 * adds an 11th invested stock or an 11th follow, or tries a custom value.
 */
export const FREE_INVESTED_LIMIT = 10;
export const FREE_FOLLOW_LIMIT = 10;

const KEY = "finn.plan.v1";
// The two stores that decide how many stocks a reader has (lib/invested.ts and lib/follow.ts). Read raw here so this file imports nothing.
const HOLDINGS_KEY = "finn.holdings.v2";
const FOLLOW_KEY = "finn.follow.v1";
const NEWS_KEY = "finn.newsfollow.v1";

type State = { pro: boolean; sheet: boolean; reason: "invested" | "follows" | "lines" | "plans"; toast: string | null };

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

/** True when adding `id` is allowed: Pro, a Free reader under the limit, or something they already have. Pure, so it can be tested. */
export function withinLimit(have: ReadonlySet<string>, id: string, limit: number, pro: boolean): boolean {
  return pro || have.has(id) || have.size < limit;
}

function readJson(key: string): Record<string, unknown> {
  try {
    const data: unknown = JSON.parse(window.localStorage.getItem(key) ?? "{}");
    return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

/** The stocks a reader has put money into with an amount of their own. Sample holdings do not count. */
export function investedSymbols(): Set<string> {
  const out = new Set<string>();
  for (const [symbol, h] of Object.entries(readJson(HOLDINGS_KEY) as Record<string, { amount?: unknown; sample?: unknown }>)) {
    if (!h?.sample && typeof h?.amount === "number" && h.amount > 0) out.add(symbol);
  }
  return out;
}

/** Everything followed: companies, people and topics, and news topics and sources. Kinds are prefixed so ids cannot clash. */
export function followIds(): Set<string> {
  const out = new Set<string>();
  const follow = readJson(FOLLOW_KEY);
  const news = readJson(NEWS_KEY);
  for (const kind of ["companies", "people", "topics"]) {
    const list = follow[kind];
    if (Array.isArray(list)) for (const v of list) if (typeof v === "string") out.add(`${kind}:${v}`);
  }
  for (const kind of ["topics", "sources"]) {
    const list = news[kind];
    if (Array.isArray(list)) for (const v of list) if (typeof v === "string") out.add(`news-${kind}:${v}`);
  }
  return out;
}

/** Putting money into a new stock. The 11th on Free opens the plans sheet and this returns false. */
export function canAddInvested(symbol: string): boolean {
  load();
  if (withinLimit(investedSymbols(), symbol, FREE_INVESTED_LIMIT, state.pro)) return true;
  openUpgrade("invested");
  return false;
}

/** Following something new. `key` is the prefixed id from followKey(). The 11th on Free opens the plans sheet. */
export function canAddFollow(key: string): boolean {
  load();
  if (withinLimit(followIds(), key, FREE_FOLLOW_LIMIT, state.pro)) return true;
  openUpgrade("follows");
  return false;
}

export function followKey(kind: string, id: string): string {
  return `${kind}:${id}`;
}
