"use client";

/**
 * Demo mode: the app serves what was captured (public/data for the Brief and the researched companies, public/demo/ask.json for
 * the preset questions) and never waits on the research engine. Live mode talks to the engine and falls back to the capture.
 *
 * Default is demo. NEXT_PUBLIC_DEMO_MODE=false makes live the default; ?live=1 or ?demo=1 on any address overrides it for the
 * rest of the browser tab's session (the choice is remembered in sessionStorage so moving between tabs keeps it).
 */
import { useSyncExternalStore } from "react";
import { API_URL } from "@/lib/api";
import type { AskResult } from "@/lib/research";

const ENV_DEMO = process.env.NEXT_PUBLIC_DEMO_MODE?.trim().toLowerCase() !== "false";
const KEY = "finn-mode";

type Store = Pick<Storage, "getItem" | "setItem">;

/** The mode for an address's query string: ?live=1 and ?demo=1 win and are remembered; otherwise the remembered choice; otherwise the default. */
export function resolveDemoMode(search: string, store: Store | null, envDemo: boolean = ENV_DEMO): boolean {
  const params = new URLSearchParams(search);
  let chosen: "live" | "demo" | null = null;
  if (params.get("live") === "1") chosen = "live";
  else if (params.get("demo") === "1") chosen = "demo";
  try {
    if (chosen) store?.setItem(KEY, chosen);
    else {
      const saved = store?.getItem(KEY);
      if (saved === "live" || saved === "demo") chosen = saved;
    }
  } catch {
    /* storage can be blocked (private window): the override still applies for this page */
  }
  return chosen ? chosen === "demo" : envDemo;
}

function currentMode(): boolean {
  let store: Store | null = null;
  try {
    store = window.sessionStorage;
  } catch {
    store = null;
  }
  return resolveDemoMode(window.location.search, store);
}

const noSubscribe = () => () => {};

/** True in demo mode. The server render and the first client render use the build's default, so hydration always matches. */
export function useDemoMode(): boolean {
  return useSyncExternalStore(noSubscribe, currentMode, () => ENV_DEMO);
}

let warmed = false;

/** One background ping so a sleeping engine is waking while someone looks at the demo. Never awaited; every error is ignored. */
export function warmEngine(): void {
  if (warmed || !API_URL) return;
  warmed = true;
  fetch(`${API_URL}/health`, { cache: "no-store" }).catch(() => {});
}

// ----------------------------------------------------------------------------------------------- the captured answers
export type AskSnapshot = { schema: number; capturedAt: string; answers: Record<string, Record<string, AskResult>> };

let snapshot: Promise<AskSnapshot | null> | null = null;

/** public/demo/ask.json, asked once; null when it is missing (the Ask box then needs the engine, as before). */
export function loadAskSnapshot(): Promise<AskSnapshot | null> {
  snapshot ??= fetch("/demo/ask.json", { cache: "no-store" })
    .then((res) => (res.ok ? (res.json() as Promise<AskSnapshot>) : null))
    .catch(() => null);
  return snapshot;
}

/** The captured questions for one company, in capture order. */
export function presetQuestions(snap: AskSnapshot | null, symbol: string): string[] {
  return Object.keys(snap?.answers?.[symbol] ?? {});
}

/** The captured answer to exactly this question, or null. */
export function presetAnswer(snap: AskSnapshot | null, symbol: string, question: string): AskResult | null {
  return snap?.answers?.[symbol]?.[question.trim()] ?? null;
}
