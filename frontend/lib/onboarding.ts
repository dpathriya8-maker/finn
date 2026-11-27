"use client";

import { useSyncExternalStore } from "react";

/** First visit only: a flag in this browser says onboarding was finished or skipped. */
const KEY = "finn.onboarded.v1";
const listeners = new Set<() => void>();

function read(): boolean {
  try {
    return window.localStorage.getItem(KEY) === "1";
  } catch {
    return true; // storage blocked: never trap the reader behind a screen that cannot remember it was dismissed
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

/** True once onboarding is done. The server render and first paint say done, so nothing flashes and hydration matches. */
export function useOnboarded(): boolean {
  return useSyncExternalStore(subscribe, read, () => true);
}

export function finishOnboarding(): void {
  try {
    window.localStorage.setItem(KEY, "1");
  } catch {
    /* nothing to remember it with */
  }
  listeners.forEach((l) => l());
}

export function restartOnboarding(): void {
  try {
    window.localStorage.removeItem(KEY);
  } catch {
    /* nothing to clear */
  }
  listeners.forEach((l) => l());
}
