"use client";

import { DataAsOf } from "@/components/DataAsOf";
import { WindowButton } from "@/components/WindowButton";
import { groupItems, highlightsTitle, selectItems, windowLabel } from "@/lib/brief";
import { homeSummary } from "@/lib/home";
import { useGreeting } from "@/lib/profile";
import { usePortfolioBrief } from "@/lib/portfolio";
import { useWindow } from "@/lib/useWindow";

/**
 * The greeting and the one-line summary, "Good evening · 3 things changed, 1 needs attention", then what window that counts
 * and when the data was made. The counts are worked out in code from the same filings as the cards below.
 */
export function HomeHeader() {
  // "Good evening, Asha · Sun, 15 Nov" without the date. Empty until the page is on the device.
  const hello = useGreeting().split(" · ").slice(0, -1).join(" · ");
  const briefState = usePortfolioBrief();
  const win = useWindow(true);

  let summary: ReturnType<typeof homeSummary> = [];
  if (briefState.kind === "ready") {
    const brief = briefState.data;
    const muted = win.settings.mutedSymbols;
    const companies = brief.companies.filter((c) => !muted.includes(c.symbol)).length;
    // None of the held companies has data: no summary, the card below says why.
    if (brief.companies.length > 0) summary = homeSummary(groupItems(selectItems(brief, win.hours, muted)), companies);
  }

  return (
    <section aria-label="Summary">
      <div className="flex items-start justify-between gap-2">
        {/* Two lines are kept free so nothing below jumps when the data and the device's clock arrive. */}
        <h1 className="min-h-[3.25rem] min-w-0 text-title font-semibold tracking-tight">
          {hello && <span>{hello}</span>}
          {hello && summary.length > 0 && <span className="text-ink-faint"> · </span>}
          <span data-testid="summary">
            {summary.map((part, i) => (
              <span key={part.text}>
                {i > 0 && ", "}
                {/* A count and its words stay on one line; only the long quiet-day sentence may wrap. */}
                <span className={part.tone === "good" ? "text-good" : `whitespace-nowrap ${part.text.includes("attention") ? "text-watch" : ""}`}>{part.text}</span>
              </span>
            ))}
          </span>
        </h1>
        <WindowButton hours={win.hours} />
      </div>
      <div className="mt-1 flex flex-wrap gap-x-1.5 text-xs text-ink-faint">
        <p>{win.stale ? `Latest highlights: ${windowLabel(win.hours)}` : highlightsTitle(win.hours).replace("Highlights: last", "Last")}</p>
        <span aria-hidden="true">·</span>
        <div data-testid="data-as-of">
          <DataAsOf stale={win.stale} />
        </div>
      </div>
    </section>
  );
}
