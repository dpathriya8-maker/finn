"use client";

import { useEffect, useMemo, useSyncExternalStore, type RefObject } from "react";

/** The filings whose card the reader has seen or opened, kept in this browser only. It drives the Brief's progress bar. */
const KEY = "finn.reviewed.v1";
const EMPTY = "[]";
const KEEP = 500;
/** A card counts as seen when most of it has been on screen for this long. */
const DWELL_MS = 1000;
const listeners = new Set<() => void>();
let fallback = EMPTY; // used when storage is blocked: progress then lasts until the page is closed

function readRaw(): string {
  try {
    return window.localStorage.getItem(KEY) ?? fallback;
  } catch {
    return fallback;
  }
}

export function parseReviewed(raw: string): string[] {
  try {
    const data: unknown = JSON.parse(raw);
    return Array.isArray(data) ? [...new Set(data.filter((v): v is string => typeof v === "string"))].slice(-KEEP) : [];
  } catch {
    return [];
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

export function markReviewed(ids: readonly string[]): void {
  const have = parseReviewed(readRaw());
  const added = ids.filter((id) => !have.includes(id));
  if (added.length === 0) return;
  fallback = JSON.stringify([...have, ...added].slice(-KEEP));
  try {
    window.localStorage.setItem(KEY, fallback);
  } catch {
    // not kept
  }
  listeners.forEach((listener) => listener());
}

export function useReviewed(): ReadonlySet<string> {
  const raw = useSyncExternalStore(subscribe, readRaw, () => EMPTY);
  return useMemo(() => new Set(parseReviewed(raw)), [raw]);
}

/** Mark a card's filings reviewed once the card has really been looked at. */
export function useSeen(ref: RefObject<HTMLElement | null>, ids: readonly string[], enabled: boolean): void {
  const key = ids.join("|");
  useEffect(() => {
    const el = ref.current;
    if (!el || !enabled || typeof IntersectionObserver === "undefined") return;
    let timer: number | undefined;
    const observer = new IntersectionObserver(
      ([entry]) => {
        window.clearTimeout(timer);
        if (entry.intersectionRatio >= 0.75) timer = window.setTimeout(() => markReviewed(key.split("|")), DWELL_MS);
      },
      { threshold: [0, 0.75] },
    );
    observer.observe(el);
    return () => {
      window.clearTimeout(timer);
      observer.disconnect();
    };
  }, [ref, key, enabled]);
}
