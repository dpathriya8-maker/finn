"use client";

import Link from "next/link";
import { useState } from "react";
import { CollapsedRow } from "@/components/brief/CollapsedRow";
import { CompanyCard } from "@/components/brief/CompanyCard";
import { FirstVisitHint } from "@/components/brief/FirstVisitHint";
import { MutedNote } from "@/components/brief/MutedNote";
import { PortfolioSummary } from "@/components/brief/PortfolioSummary";
import { PricesProvider } from "@/components/brief/PricesContext";
import { CaughtUp } from "@/components/CaughtUp";
import { ExpertShelf } from "@/components/home/ExpertShelf";
import { NewsShelf } from "@/components/home/NewsShelf";
import { Shelf } from "@/components/home/Shelf";
import { StockCard } from "@/components/home/StockCard";
import type { useHomeFeed } from "@/components/home/useHomeFeed";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { staleNotes, windowLabel, WINDOWS, type CompanyGroup } from "@/lib/brief";
import { SHELF_MAX } from "@/lib/home";
import { useOnboarded } from "@/lib/onboarding";
import { LIVE_LINE } from "@/lib/portfolio";
import { markReviewed } from "@/lib/reviewed";
import { updateSettings } from "@/lib/settings";

type Picked = { shelf: "attention" | "results"; symbol: string };

const filings = (groups: CompanyGroup[]) => groups.reduce((sum, g) => sum + g.items.length, 0);

/** The Invested side of the home: the shelves, then the quieter filings in collapsed rows, then the end. */
export function HomeFeed({ feed }: { feed: ReturnType<typeof useHomeFeed> }) {
  const { state, brief, held, win, groups, attention, results, rest } = feed;
  const [picked, setPicked] = useState<Picked | null>(null);
  // Cards behind the first-visit screens have not been seen by anyone.
  const onboarded = useOnboarded();

  if (state === "loading") return <div className="h-64 animate-pulse rounded-card bg-line" aria-label="Loading your brief" />;
  if (!brief) {
    return (
      <section className="card p-4">
        <h2 className="text-base font-medium text-watch">Your brief is unavailable right now</h2>
        <p className="mt-1 text-sm text-ink-soft">The data file could not be loaded. Check your connection and reload.</p>
      </section>
    );
  }

  const withData = new Set(brief.companies.map((c) => c.symbol));
  const noData = held.filter((symbol) => !withData.has(symbol));
  if (held.length > 0 && brief.companies.length === 0) {
    return (
      <>
        <section className="card p-4">
          <p className="text-sm font-medium">{LIVE_LINE.replace("this company", held.length === 1 ? "this company" : "these companies")}</p>
          <p className="mt-1 text-xs leading-5 text-ink-faint">{held.join(", ")}</p>
          <Link href="/settings/investments" className="btn-secondary mt-3 w-full">
            My investments
          </Link>
        </section>
        <NewsShelf />
        <ExpertShelf />
      </>
    );
  }

  const muted = win.settings.mutedSymbols;
  const stale = staleNotes(brief);
  const empty = groups.high.length + groups.medium.length + groups.low.length + groups.routine.length === 0;
  const wider = WINDOWS.find((w) => w.hours > win.hours);
  const openGroup = picked ? (picked.shelf === "attention" ? attention : results).find((g) => g.symbol === picked.symbol) : undefined;

  const cards = (shelf: Picked["shelf"], list: CompanyGroup[]) =>
    list.slice(0, SHELF_MAX).map((group) => (
      <StockCard
        key={group.symbol}
        group={group}
        watch={onboarded}
        open={picked?.shelf === shelf && picked.symbol === group.symbol}
        onOpen={() => {
          markReviewed(group.items.map((item) => item.id));
          setPicked({ shelf, symbol: group.symbol });
        }}
      />
    ));

  return (
    <PricesProvider brief={brief}>
      <PortfolioSummary companies={brief.companies} />
      {win.widened && (
        <p className="text-xs text-ink-faint" data-testid="widened-note">
          Nothing material in the last {windowLabel(win.settings.windowHours)}, so this looks further back.
        </p>
      )}
      <FirstVisitHint />
      {held.length === 0 && (
        <p className="text-xs leading-5 text-ink-faint">
          Showing a demo portfolio of {brief.companies.length} companies.{" "}
          <Link href="/settings/investments" className="font-medium text-accent underline underline-offset-2">
            Add yours
          </Link>
        </p>
      )}
      {noData.length > 0 && (
        <p className="mt-1 text-xs leading-5 text-ink-faint">
          {noData.join(", ")}: {LIVE_LINE.replace("this company", noData.length === 1 ? "this company" : "these companies")}
        </p>
      )}
      {stale.length > 0 && (
        <p className="mt-3 rounded-button bg-watch-bg px-3 py-2 text-xs text-watch" role="status">
          Some data is older than the rest. {stale.join("; ")}.
        </p>
      )}

      {attention.length > 0 && (
        <Shelf title="Needs attention" count={filings(attention)} hint="Risks and the biggest filings first" tint="tint-attention" seeAll="/filings?show=attention">
          {cards("attention", attention)}
        </Shelf>
      )}
      {results.length > 0 && (
        <Shelf title="Results" count={filings(results)} hint="Quarterly numbers, from the filing" tint="tint-results" seeAll="/filings?show=results">
          {cards("results", results)}
        </Shelf>
      )}
      <NewsShelf />
      <ExpertShelf />

      <CollapsedRow label="worth a look" hint="Material, but not urgent" items={rest.worth} referenceIso={brief.generated_at} />
      <CollapsedRow
        label={rest.low.length === 1 ? "lower-priority filing" : "lower-priority filings"}
        hint="Tap to see them"
        items={rest.low}
        referenceIso={brief.generated_at}
      />
      <CollapsedRow
        label={groups.routine.length === 1 ? "routine filing" : "routine filings"}
        hint="Meeting notices, trading windows, newspaper copies and similar"
        items={groups.routine}
        referenceIso={brief.generated_at}
      />

      {empty && wider && (
        <button type="button" onClick={() => updateSettings({ windowHours: wider.hours })} className="btn-secondary mt-4 w-full">
          Look back {wider.label}
        </button>
      )}

      <MutedNote muted={muted} />

      <CaughtUp generatedAt={brief.generated_at} latest className="mt-6" />

      <BottomSheet open={openGroup !== undefined} onClose={() => setPicked(null)} title="What changed">
        {openGroup && <CompanyCard key={openGroup.symbol} group={openGroup} referenceIso={brief.generated_at} size="md" defaultOpen />}
      </BottomSheet>
    </PricesProvider>
  );
}
