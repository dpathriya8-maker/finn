"use client";

import { useMemo } from "react";
import { groupItems, selectItems } from "@/lib/brief";
import { attentionShelf, categoryShelf, leftOver, SHELF_MAX } from "@/lib/home";
import type { Brief } from "@/lib/types";
import { useJson } from "@/lib/useJson";
import { useWindow } from "@/lib/useWindow";

/** The home's filings for the window being shown: the two shelves, and what is left for the collapsed rows. */
export function useHomeFeed() {
  const briefState = useJson<Brief>("/data/brief.json");
  const win = useWindow(true);
  const brief = briefState.kind === "ready" ? briefState.data : null;
  const muted = win.settings.mutedSymbols;
  const feed = useMemo(() => {
    const groups = groupItems(brief ? selectItems(brief, win.hours, muted) : []);
    const attention = attentionShelf(groups);
    const results = categoryShelf(groups, "results");
    // The cards actually on screen are the ones there are to review.
    const cards = [...attention.slice(0, SHELF_MAX), ...results.slice(0, SHELF_MAX)].map((g) => g.items.map((item) => item.id));
    return { groups, attention, results, rest: leftOver(groups), cards };
  }, [brief, win.hours, muted]);
  return { state: briefState.kind, brief, win, ...feed };
}
