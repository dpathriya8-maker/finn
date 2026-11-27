"use client";

import Link from "next/link";
import { useSearchParams } from "next/navigation";
import { CollapsedRow } from "@/components/brief/CollapsedRow";
import { GroupSection } from "@/components/brief/GroupSection";
import { NewsSection } from "@/components/brief/NewsSection";
import { PricesProvider } from "@/components/brief/PricesContext";
import { CaughtUp } from "@/components/CaughtUp";
import { WindowHeader } from "@/components/WindowHeader";
import { companySections, groupItems, selectItems, summaryParts, windowLabel, WINDOWS } from "@/lib/brief";
import { attentionShelf, categoryShelf } from "@/lib/home";
import { updateSettings } from "@/lib/settings";
import type { Brief } from "@/lib/types";
import { useJson } from "@/lib/useJson";
import { useWindow } from "@/lib/useWindow";

const VIEWS = {
  all: { title: "All filings", hint: "" },
  attention: { title: "Needs attention", hint: "Risks and the biggest filings first" },
  results: { title: "Results", hint: "Quarterly numbers, from the filing" },
  management: { title: "Management changes", hint: "Who is joining and who is leaving" },
  news: { title: "From what you follow", hint: "" },
} as const;

type View = keyof typeof VIEWS;

const viewOf = (value: string | null): View => (value && value in VIEWS ? (value as View) : "all");

/**
 * Every filing of the window, grouped by priority with the routine ones collapsed. The home shows the top of this; "See all" and
 * the Results, Mgmt changes and Filings shortcuts open it, with `?show=` narrowing it to one kind.
 */
export function FilingsList() {
  const view = viewOf(useSearchParams().get("show"));
  const briefState = useJson<Brief>("/data/brief.json");
  const { hours, widened, settings } = useWindow(true);
  const { title, hint } = VIEWS[view];

  const header = (
    <>
      <Link href={view === "all" ? "/" : "/filings"} className="inline-flex min-h-11 items-center text-sm font-medium text-accent">
        {view === "all" ? "← Brief" : "← All filings"}
      </Link>
      <WindowHeader title={title} staleTitle={title} widen>
        {hint && <p className="mt-1 text-xs text-ink-soft">{hint}</p>}
      </WindowHeader>
    </>
  );

  if (briefState.kind === "loading") {
    return (
      <>
        {header}
        <div className="mt-4 h-64 animate-pulse rounded-card bg-line" aria-label="Loading your filings" />
      </>
    );
  }
  if (briefState.kind === "error") {
    return (
      <>
        {header}
        <section className="card mt-4 p-4">
          <h2 className="text-base font-medium text-watch">Your filings are unavailable right now</h2>
          <p className="mt-1 text-sm text-ink-soft">The data file could not be loaded. Check your connection and reload.</p>
        </section>
      </>
    );
  }

  const brief = briefState.data;
  if (view === "news") {
    return (
      <>
        {header}
        <NewsSection limit={30} />
      </>
    );
  }

  const groups = groupItems(selectItems(brief, hours, settings.mutedSymbols));
  const sections = companySections(groups);
  const companyCount = brief.companies.filter((c) => !settings.mutedSymbols.includes(c.symbol)).length;
  const only = view === "attention" ? attentionShelf(groups) : view === "results" ? categoryShelf(groups, "results") : view === "management" ? categoryShelf(groups, "management_change") : null;
  const empty = only ? only.length === 0 : groups.high.length + groups.medium.length + groups.low.length + groups.routine.length === 0;
  const wider = WINDOWS.find((w) => w.hours > hours);

  return (
    <PricesProvider brief={brief}>
      {header}
      {view === "all" && (
        <p className="mt-3 text-sm font-semibold" data-testid="summary">
          {summaryParts(groups, companyCount).map((part, i) => (
            <span key={part.text}>
              {i > 0 && <span className="text-ink-faint"> · </span>}
              <span className={part.tone === "bad" ? "text-bad" : part.tone === "good" ? "text-good" : undefined}>{part.text}</span>
            </span>
          ))}
        </p>
      )}
      {widened && (
        <p className="mt-1 text-xs text-ink-faint" data-testid="widened-note">
          Nothing material in the last {windowLabel(settings.windowHours)}, so this looks further back.
        </p>
      )}

      <div className="mt-4">
        {only ? (
          <GroupSection title={title} hint={hint} groups={only} size="md" referenceIso={brief.generated_at} />
        ) : (
          <>
            <GroupSection title="Needs attention" hint="Risks and the biggest filings first" groups={sections.needs} size="lg" referenceIso={brief.generated_at} />
            <GroupSection title="Worth a look" hint="Material, but not urgent" groups={sections.worth} size="md" referenceIso={brief.generated_at} />
            <CollapsedRow
              label={groups.low.length === 1 ? "lower-priority filing" : "lower-priority filings"}
              hint="Tap to see them"
              items={groups.low}
              referenceIso={brief.generated_at}
            />
            <CollapsedRow
              label={groups.routine.length === 1 ? "routine filing" : "routine filings"}
              hint="Meeting notices, trading windows, newspaper copies and similar"
              items={groups.routine}
              referenceIso={brief.generated_at}
            />
          </>
        )}
      </div>

      {only && empty && <p className="card px-4 py-3 text-sm text-ink-soft">None in the last {windowLabel(hours)}.</p>}
      {empty && wider && (
        <button type="button" onClick={() => updateSettings({ windowHours: wider.hours })} className="btn-secondary mt-4 w-full">
          Look back {wider.label}
        </button>
      )}

      {settings.mutedSymbols.length > 0 && (
        <p className="mt-4 text-center text-xs text-ink-faint">
          {settings.mutedSymbols.length} {settings.mutedSymbols.length === 1 ? "company is" : "companies are"} muted.{" "}
          <Link href="/settings#muted" className="font-medium text-ink-soft underline underline-offset-2">
            Manage
          </Link>
        </p>
      )}

      {view === "all" && <NewsSection />}
      <CaughtUp generatedAt={brief.generated_at} className="mt-6" />
    </PricesProvider>
  );
}
