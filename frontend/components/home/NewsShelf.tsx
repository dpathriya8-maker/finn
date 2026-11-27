"use client";

import { Shelf } from "@/components/home/Shelf";
import { Avatar } from "@/components/ui/Price";
import { whenLabel } from "@/lib/brief";
import { useFollow } from "@/lib/follow";
import { useInvested } from "@/lib/invested";
import { SHELF_MAX } from "@/lib/home";
import { becauseNames, matchNews, useNewsFollow, type NewsFile } from "@/lib/news";
import { useJson } from "@/lib/useJson";

/** "From what you follow": captured headlines about what the reader follows. Nothing to show, no shelf. */
export function NewsShelf() {
  const follow = useFollow();
  const news = useNewsFollow();
  const holdings = useInvested();
  const state = useJson<NewsFile>("/demo/news.json");
  if (state.kind !== "ready") return null;
  const invested = Object.entries(holdings).filter(([, h]) => (h.amount ?? 0) > 0).map(([symbol]) => symbol);
  const matched = matchNews(state.data.items, follow, news, invested);
  if (matched.length === 0) return null;

  return (
    <div data-testid="news-section">
      <Shelf title="From what you follow" hint="Headlines from a public news feed" tint="bg-tint-follow" seeAll="/filings?show=news">
        {matched.slice(0, SHELF_MAX).map((item) => {
          const because = becauseNames(item, follow, news, invested);
          const company = item.tags.find((t) => t.kind === "company");
          return (
            <a key={item.link} href={item.link} target="_blank" rel="noopener noreferrer" className="card flex h-full min-w-0 flex-col p-3">
              <span className="flex min-w-0 items-start gap-2">
                <Avatar symbol={company?.id ?? because[0] ?? item.source} name={company?.label ?? company?.id ?? because[0] ?? item.source} size={36} />
                <span className="line-clamp-3 min-w-0 flex-1 break-words text-sm font-medium">{item.headline}</span>
              </span>
              <span className="mt-auto block pt-2 text-xs text-ink-faint">
                <span className="block truncate">
                  {item.source} · {whenLabel(item.time, state.data.captured_at)} <span className="font-medium text-accent">↗</span>
                </span>
                <span className="block truncate">Because you follow: {because.join(", ")}</span>
              </span>
            </a>
          );
        })}
      </Shelf>
    </div>
  );
}
