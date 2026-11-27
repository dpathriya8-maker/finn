"use client";

import { useMemo } from "react";
import { mergeBriefs } from "@/lib/followMatch";
import { useInvested } from "@/lib/invested";
import type { Brief } from "@/lib/types";
import { useJson, type LoadState } from "@/lib/useJson";

/**
 * The companies the "Invested" side of the app is about. With nothing under My investments it is the demo portfolio; once the
 * reader adds companies it is those, taken from every file that has data (portfolio and research). A held company with no data
 * simply is not here: nothing is made up for it.
 */
export function scopeBrief(portfolio: Brief, research: Brief | null, held: readonly string[]): Brief {
  if (held.length === 0) return portfolio;
  const all = mergeBriefs(portfolio, research) ?? portfolio;
  const mine = new Set(held);
  return {
    ...portfolio,
    companies: all.companies.filter((c) => mine.has(c.symbol)),
    items: all.items.filter((i) => mine.has(i.symbol)),
    signals: all.signals.filter((s) => mine.has(s.symbol)),
  };
}

export function usePortfolioBrief(): LoadState<Brief> & { held: string[] } {
  const holdings = useInvested();
  const held = useMemo(() => Object.keys(holdings), [holdings]);
  const portfolio = useJson<Brief>("/data/brief.json");
  const research = useJson<Brief>(held.length > 0 ? "/data/research_brief.json" : null);
  const waiting = held.length > 0 && research.kind === "loading";
  const own = portfolio.kind === "ready" ? portfolio.data : null;
  const extra = research.kind === "ready" ? research.data : null;
  const data = useMemo(() => (own ? scopeBrief(own, extra, held) : null), [own, extra, held]);
  if (portfolio.kind === "error") return { kind: "error", held };
  return data && !waiting ? { kind: "ready", data, held } : { kind: "loading", held };
}

export const LIVE_LINE = "Updates for this company appear in live mode.";
