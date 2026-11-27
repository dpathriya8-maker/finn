"use client";

import { useMemo, useSyncExternalStore } from "react";
import type { Follow } from "@/lib/follow";
import { canAddFollow, followKey } from "@/lib/plan";

/** News the capture script (scripts/capture_news.py) took from a public RSS feed. Never written by hand. */
export type NewsTag = { kind: "company" | "topic" | "person"; id: string; label?: string };
export type NewsItem = { headline: string; source: string; time: string; link: string; tags: NewsTag[] };
export type NewsFile = { schema: number; captured_at: string; items: NewsItem[] };

/** Topic ids match TOPICS in scripts/capture_news.py. */
export const NEWS_TOPICS = [
  { id: "rbi", label: "RBI policy" },
  { id: "defence", label: "Defence" },
  { id: "ev", label: "EV" },
  { id: "banking", label: "Banking" },
  { id: "semis", label: "Electronics" },
] as const;

export function newsTopicLabel(id: string): string {
  return NEWS_TOPICS.find((t) => t.id === id)?.label ?? id;
}

/** What the reader follows beyond companies and people: news topics and news sources. */
export type NewsFollow = { topics: string[]; sources: string[] };

const KEY = "finn.newsfollow.v1";
const EMPTY = "{}";
const listeners = new Set<() => void>();

function readRaw(): string {
  try {
    return window.localStorage.getItem(KEY) ?? EMPTY;
  } catch {
    return EMPTY;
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

function strings(value: unknown): string[] {
  return Array.isArray(value) ? [...new Set(value.filter((v): v is string => typeof v === "string" && v.length > 0 && v.length <= 80))].slice(0, 100) : [];
}

export function parseNewsFollow(raw: string): NewsFollow {
  try {
    const data: unknown = JSON.parse(raw);
    if (data && typeof data === "object") {
      const o = data as Record<string, unknown>;
      return { topics: strings(o.topics), sources: strings(o.sources) };
    }
  } catch {
    /* fall through */
  }
  return { topics: [], sources: [] };
}

export function toggleNewsFollow(kind: keyof NewsFollow, id: string): void {
  const current = parseNewsFollow(readRaw());
  const list = current[kind];
  if (!list.includes(id) && !canAddFollow(followKey(`news-${kind}`, id))) return; // Free plan: the 11th follow opens the plans sheet
  const next = { ...current, [kind]: list.includes(id) ? list.filter((x) => x !== id) : [...list, id] };
  try {
    window.localStorage.setItem(KEY, JSON.stringify(next));
  } catch {
    /* storage unavailable: nothing to persist */
  }
  listeners.forEach((listener) => listener());
}

export function useNewsFollow(): NewsFollow {
  const raw = useSyncExternalStore(subscribe, readRaw, () => EMPTY);
  return useMemo(() => parseNewsFollow(raw), [raw]);
}

/** True when the reader follows at least one company, person or news topic. */
export function followsAnything(follow: Pick<Follow, "companies" | "people">, news: NewsFollow, invested: readonly string[]): boolean {
  return follow.companies.length + follow.people.length + news.topics.length + invested.length > 0;
}

/** Does this tag belong to something the reader follows? */
function followed(tag: NewsTag, companies: Set<string>, people: Set<string>, topics: Set<string>): boolean {
  return (tag.kind === "company" && companies.has(tag.id)) || (tag.kind === "person" && people.has(tag.id.toLowerCase())) || (tag.kind === "topic" && topics.has(tag.id));
}

/** The names of what the reader follows that this headline is about, for "Because you follow: ...". At most two. */
export function becauseNames(item: NewsItem, follow: Pick<Follow, "companies" | "people">, news: NewsFollow, invested: readonly string[] = []): string[] {
  const companies = new Set([...follow.companies, ...invested]);
  const people = new Set(follow.people.map((p) => p.toLowerCase()));
  const topics = new Set(news.topics);
  const names = item.tags.filter((t) => followed(t, companies, people, topics)).map((t) => t.label ?? t.id);
  return [...new Set(names)].slice(0, 2);
}

/**
 * The captured headlines about what the reader follows, newest first. A headline matches when it was found for a followed company
 * (followed or invested), person or topic. If the reader follows news sources, only those sources are kept.
 */
export function matchNews(items: readonly NewsItem[], follow: Pick<Follow, "companies" | "people">, news: NewsFollow, invested: readonly string[] = []): NewsItem[] {
  const companies = new Set([...follow.companies, ...invested]);
  const people = new Set(follow.people.map((p) => p.toLowerCase()));
  const topics = new Set(news.topics);
  const sources = new Set(news.sources.map((s) => s.toLowerCase()));
  return items
    .filter((item) => item.tags.some((t) => followed(t, companies, people, topics)))
    .filter((item) => sources.size === 0 || sources.has(item.source.toLowerCase()))
    .sort((a, b) => Date.parse(b.time) - Date.parse(a.time));
}

/** The sources in the captured news, most frequent first. */
export function topSources(items: readonly NewsItem[], limit = 6): string[] {
  const counts = new Map<string, number>();
  for (const item of items) counts.set(item.source, (counts.get(item.source) ?? 0) + 1);
  return [...counts].sort((a, b) => b[1] - a[1] || a[0].localeCompare(b[0])).slice(0, limit).map(([s]) => s);
}
