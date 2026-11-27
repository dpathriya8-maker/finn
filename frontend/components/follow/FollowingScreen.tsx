"use client";

import Link from "next/link";
import type { ReactNode } from "react";
import { CloseIcon } from "@/components/ui/Icons";
import { toggleFollow, useFollow } from "@/lib/follow";
import { shortName } from "@/lib/headline";
import { useInvested } from "@/lib/invested";
import { newsTopicLabel, NEWS_TOPICS, toggleNewsFollow, topSources, useNewsFollow, type NewsFile } from "@/lib/news";
import { peopleFromBrief } from "@/lib/people";
import type { Brief } from "@/lib/types";
import { useJson } from "@/lib/useJson";

type Chip = { id: string; label: string; note?: string; onRemove?: () => void };
type Suggestion = { id: string; label: string };

function Group({ title, hint, chips, suggestions, onAdd, empty }: { title: string; hint: string; chips: Chip[]; suggestions: Suggestion[]; onAdd: (id: string) => void; empty: string }): ReactNode {
  return (
    <section aria-label={title} className="mt-7">
      <h2 className="text-sm font-semibold">{title}</h2>
      <p className="mt-0.5 text-xs leading-5 text-ink-faint">{hint}</p>
      {chips.length > 0 ? (
        <ul className="mt-3 flex flex-wrap gap-2" aria-label={`${title} you follow`}>
          {chips.map((chip) => (
            <li key={chip.id} className="flex min-h-11 max-w-full items-center rounded-full border border-line bg-surface pl-3">
              <span className="min-w-0 truncate text-sm font-medium">{chip.label}</span>
              {chip.note && <span className="ml-1.5 shrink-0 text-xs text-ink-faint">{chip.note}</span>}
              {chip.onRemove ? (
                <button type="button" aria-label={`Stop following ${chip.label}`} onClick={chip.onRemove} className="ml-1 inline-flex size-11 shrink-0 items-center justify-center rounded-full text-ink-soft">
                  <CloseIcon size={14} />
                </button>
              ) : (
                <span className="w-3" aria-hidden="true" />
              )}
            </li>
          ))}
        </ul>
      ) : (
        <p className="mt-3 text-sm text-ink-soft">{empty}</p>
      )}
      {suggestions.length > 0 && (
        <>
          <p className="mt-4 text-xs font-medium text-ink-faint">Add</p>
          <ul className="mt-2 flex flex-wrap gap-2" aria-label={`Add to ${title}`}>
            {suggestions.map((s) => (
              <li key={s.id}>
                <button type="button" onClick={() => onAdd(s.id)} className="inline-flex min-h-11 items-center rounded-full border border-dashed border-line px-3.5 text-sm text-ink-soft">
                  + {s.label}
                </button>
              </li>
            ))}
          </ul>
        </>
      )}
    </section>
  );
}

/** Four chip groups: what you follow, kept on this phone. The Brief's "From what you follow" is built from them. */
export function FollowingScreen() {
  const follow = useFollow();
  const news = useNewsFollow();
  const holdings = useInvested();
  const briefState = useJson<Brief>("/data/brief.json");
  const newsState = useJson<NewsFile>("/demo/news.json");
  const brief = briefState.kind === "ready" ? briefState.data : null;
  const items = newsState.kind === "ready" ? newsState.data.items : [];

  const names = new Map((brief?.companies ?? []).map((c) => [c.symbol, shortName(c.name)]));
  const nameOf = (symbol: string) => names.get(symbol) ?? symbol;
  const invested = Object.entries(holdings).filter(([, h]) => (h.amount ?? 0) > 0).map(([symbol]) => symbol);
  const companyChips: Chip[] = [
    ...follow.companies.map((id) => ({ id, label: nameOf(id), onRemove: () => toggleFollow("companies", id) })),
    ...invested.filter((id) => !follow.companies.includes(id)).map((id) => ({ id, label: nameOf(id), note: "Invested" })),
  ];
  const have = new Set(companyChips.map((c) => c.id));
  const companySuggestions = (brief?.companies ?? []).filter((c) => !have.has(c.symbol)).slice(0, 8).map((c) => ({ id: c.symbol, label: shortName(c.name) }));

  const people = brief ? peopleFromBrief(brief) : [];
  const peopleSuggestions = people.filter((p) => !follow.people.some((f) => f.toLowerCase() === p.followName.toLowerCase())).slice(0, 6).map((p) => ({ id: p.followName, label: p.followName }));

  const sources = topSources(items, 8).filter((s) => !news.sources.includes(s));

  return (
    <div>
      <p className="text-sm leading-6 text-ink-soft">Choose what you want to hear about. This stays on your phone.</p>
      <Group title="Companies" hint="Your invested and interested stocks." chips={companyChips} suggestions={companySuggestions} onAdd={(id) => toggleFollow("companies", id)} empty="No companies yet." />
      <Group
        title="Topics"
        hint="Themes in the news."
        chips={news.topics.map((id) => ({ id, label: newsTopicLabel(id), onRemove: () => toggleNewsFollow("topics", id) }))}
        suggestions={NEWS_TOPICS.filter((t) => !news.topics.includes(t.id)).map((t) => ({ id: t.id, label: t.label }))}
        onAdd={(id) => toggleNewsFollow("topics", id)}
        empty="No topics yet."
      />
      <Group
        title="People"
        hint="Managers named in company filings."
        chips={follow.people.map((id) => ({ id, label: id, onRemove: () => toggleFollow("people", id) }))}
        suggestions={peopleSuggestions}
        onAdd={(id) => toggleFollow("people", id)}
        empty="No people yet."
      />
      <Group
        title="News sources"
        hint="If you pick any, only these publishers show up."
        chips={news.sources.map((id) => ({ id, label: id, onRemove: () => toggleNewsFollow("sources", id) }))}
        suggestions={sources.map((s) => ({ id: s, label: s }))}
        onAdd={(id) => toggleNewsFollow("sources", id)}
        empty="All sources."
      />
      <Link href="/" className="mt-8 inline-flex min-h-11 w-full items-center justify-center rounded-full bg-accent-bg text-sm font-medium text-on-accent">
        See it in your Brief
      </Link>
    </div>
  );
}
