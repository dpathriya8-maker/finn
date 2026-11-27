"use client";

import { useSyncExternalStore } from "react";

/**
 * Free, Plus and Pro, as a demo: the plan is a flag in this browser. No account, no payment. The paywall opens at the moment a
 * limit is reached (a stock, a follow, an AI question, a custom line, or a session beyond the plan's credits).
 */
export type Tier = "free" | "plus" | "pro";
export type SessionKind = "explain" | "review";
export type Reason = "invested" | "follows" | "questions" | "lines" | "booking" | "plans";

type Limits = { name: string; stocks: number; follows: number; questions: number; customLines: boolean; sessions: Record<SessionKind, number>; explainMinutes: number };

export const LIMITS: Record<Tier, Limits> = {
  free: { name: "Free", stocks: 4, follows: 5, questions: 3, customLines: false, sessions: { explain: 0, review: 0 }, explainMinutes: 15 },
  plus: { name: "Plus", stocks: 15, follows: 25, questions: 25, customLines: true, sessions: { explain: 1, review: 0 }, explainMinutes: 15 },
  pro: { name: "Pro", stocks: Infinity, follows: Infinity, questions: Infinity, customLines: true, sessions: { explain: 1, review: 1 }, explainMinutes: 30 },
};

/** A single session bought on top of a plan. */
export const TOPUPS: Record<SessionKind, { label: string; minutes: number; price: string }> = {
  explain: { label: "Explain my alert", minutes: 15, price: "₹399" },
  review: { label: "Portfolio Review", minutes: 30, price: "₹1,499" },
};

export const NO_PAYMENT = "(demo) — no payment taken";
const TRIAL_DAYS = 7;

const KEY = "finn.plan.v1";
const USAGE_KEY = "finn.usage.v1";
// The stores that decide how many stocks and follows a reader has (lib/invested.ts, lib/follow.ts, lib/news.ts). Read raw here so this file imports nothing.
const HOLDINGS_KEY = "finn.holdings.v2";
const FOLLOW_KEY = "finn.follow.v1";
const NEWS_KEY = "finn.newsfollow.v1";

export type Subscription = { tier: Tier; since: string; trialEnds?: number; student?: boolean };
type Usage = { day: string; questions: number; sessions: Record<string, Partial<Record<SessionKind, number>>> };
export type TopUp = { kind: SessionKind; run: () => void };
type State = Subscription & { sheet: boolean; reason: Reason; topUp: TopUp | null; toast: string | null; asked: number };

const SERVER: State = { tier: "free", since: "", sheet: false, reason: "plans", topUp: null, toast: null, asked: 0 };
const listeners = new Set<() => void>();
let state: State = SERVER;
let loaded = false;
let toastTimer: ReturnType<typeof setTimeout> | undefined;

const pad = (n: number) => String(n).padStart(2, "0");
const monthOf = (now: Date) => `${now.getFullYear()}-${pad(now.getMonth() + 1)}`;
const dayOf = (now: Date) => `${monthOf(now)}-${pad(now.getDate())}`;
const previousMonth = (month: string) => monthOf(new Date(Number(month.slice(0, 4)), Number(month.slice(5, 7)) - 2, 1));

function readJson(key: string): Record<string, unknown> {
  try {
    const data: unknown = JSON.parse(window.localStorage.getItem(key) ?? "{}");
    return data && typeof data === "object" ? (data as Record<string, unknown>) : {};
  } catch {
    return {};
  }
}

function write(key: string, value: unknown): void {
  try {
    if (value === null) window.localStorage.removeItem(key);
    else window.localStorage.setItem(key, JSON.stringify(value));
  } catch {
    /* storage unavailable: it lasts for this page view */
  }
}

/** What is stored, made safe. An ended trial is Free; the old "pro" flag still counts. */
export function parseSubscription(raw: string | null, now: Date): Subscription {
  const free: Subscription = { tier: "free", since: monthOf(now) };
  if (raw === "pro") return { tier: "pro", since: monthOf(now) };
  try {
    const data = JSON.parse(raw ?? "null") as Partial<Subscription> | null;
    if (!data || (data.tier !== "plus" && data.tier !== "pro")) return free;
    if (typeof data.trialEnds === "number" && now.getTime() > data.trialEnds) return free;
    return { tier: data.tier, since: typeof data.since === "string" ? data.since : monthOf(now), trialEnds: data.trialEnds, student: data.student === true };
  } catch {
    return free;
  }
}

function usage(now: Date): Usage {
  const data = readJson(USAGE_KEY) as Partial<Usage>;
  const today = dayOf(now);
  return {
    day: today,
    questions: data.day === today && typeof data.questions === "number" ? data.questions : 0,
    sessions: data.sessions && typeof data.sessions === "object" ? data.sessions : {},
  };
}

function load(): void {
  if (loaded || typeof window === "undefined") return;
  loaded = true;
  const now = new Date();
  let raw: string | null = null;
  try {
    raw = window.localStorage.getItem(KEY);
  } catch {
    /* blocked storage: Free for this page view */
  }
  state = { ...state, ...parseSubscription(raw, now), asked: usage(now).questions };
}

function set(next: Partial<State>): void {
  state = { ...state, ...next };
  listeners.forEach((l) => l());
}

function subscribe(callback: () => void): () => void {
  listeners.add(callback);
  return () => listeners.delete(callback);
}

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

function current(): Limits {
  load();
  return LIMITS[state.tier];
}

export function openUpgrade(reason: Reason, topUp: TopUp | null = null): void {
  load();
  set({ sheet: true, reason, topUp });
}

export function closeUpgrade(): void {
  set({ sheet: false, topUp: null });
}

export function showToast(message: string): void {
  clearTimeout(toastTimer);
  set({ toast: message });
  toastTimer = setTimeout(() => set({ toast: null }), 3500);
}

export function choosePlan(tier: "plus" | "pro", how: { trial?: boolean; student?: boolean } = {}): void {
  load();
  const now = new Date();
  const next: Subscription = { tier, since: monthOf(now), trialEnds: how.trial ? now.getTime() + TRIAL_DAYS * 86_400_000 : undefined, student: how.student };
  write(KEY, next);
  set({ ...next, sheet: false, topUp: null });
  showToast(`${how.trial ? "7-day Pro trial" : how.student ? "Student Plus" : LIMITS[tier].name} ${NO_PAYMENT}`);
}

export function backToFree(): void {
  write(KEY, null);
  set({ tier: "free", trialEnds: undefined, student: false });
}

/** A college address, for the demo student plan. The address is checked on the phone and neither kept nor sent. */
export function isCollegeEmail(email: string): boolean {
  return /^[^@\s]+@[^@\s]+\.(edu|edu\.in|ac\.in)$/i.test(email.trim());
}

// ------------------------------------------------------------------------------------------------------------------ limits
/** True when adding `id` is allowed: under the limit, or something already there. Pure, so it can be tested. */
export function withinLimit(have: ReadonlySet<string>, id: string, limit: number): boolean {
  return have.has(id) || have.size < limit;
}

/** The companies under My investments, with or without amounts. Made-up entries from an earlier version do not count. */
export function investedSymbols(): Set<string> {
  const out = new Set<string>();
  for (const [symbol, h] of Object.entries(readJson(HOLDINGS_KEY) as Record<string, { sample?: unknown } | null>)) {
    if (h !== null && !h.sample) out.add(symbol);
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

export function followKey(kind: string, id: string): string {
  return `${kind}:${id}`;
}

function allow(ok: boolean, reason: Reason): boolean {
  if (!ok) openUpgrade(reason);
  return ok;
}

export function canAddInvested(symbol: string): boolean {
  const { stocks } = current();
  return allow(withinLimit(investedSymbols(), symbol, stocks), "invested");
}

/** `key` is the prefixed id from followKey(). */
export function canAddFollow(key: string): boolean {
  const { follows } = current();
  return allow(withinLimit(followIds(), key, follows), "follows");
}

/** Editing an alert line's value needs Plus or Pro. True means go ahead. */
export function requireCustomLines(): boolean {
  return allow(current().customLines, "lines");
}

export function canAsk(): boolean {
  const { questions } = current();
  return allow(usage(new Date()).questions < questions, "questions");
}

/** Count one answered AI question for today. */
export function countQuestion(): void {
  const u = usage(new Date());
  const next = { ...u, questions: u.questions + 1 };
  write(USAGE_KEY, next);
  set({ asked: next.questions });
}

// ---------------------------------------------------------------------------------------------------------------- sessions
/**
 * Sessions left this month: the plan's allowance, plus what went unused last month (it carries forward one month only), less
 * what has been used this month.
 */
export function creditsLeft(tier: Tier, since: string, used: Usage["sessions"], month: string, kind: SessionKind): number {
  const allowance = LIMITS[tier].sessions[kind];
  const last = previousMonth(month);
  const carried = since <= last ? Math.max(0, allowance - (used[last]?.[kind] ?? 0)) : 0;
  return Math.max(0, allowance + carried - (used[month]?.[kind] ?? 0));
}

export function sessionsLeft(kind: SessionKind): number {
  load();
  const now = new Date();
  return creditsLeft(state.tier, state.since, usage(now).sessions, monthOf(now), kind);
}

export function spendSession(kind: SessionKind): void {
  const now = new Date();
  const u = usage(now);
  const month = monthOf(now);
  write(USAGE_KEY, { ...u, sessions: { ...u.sessions, [month]: { ...u.sessions[month], [kind]: (u.sessions[month]?.[kind] ?? 0) + 1 } } });
}
