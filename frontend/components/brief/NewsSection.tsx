"use client";

import Link from "next/link";
import { whenLabel } from "@/lib/brief";
import { useInvested } from "@/lib/invested";
import { useFollow } from "@/lib/follow";
import { becauseNames, followsAnything, matchNews, useNewsFollow, type NewsFile } from "@/lib/news";
import { useJson } from "@/lib/useJson";

const SHOWN = 5;

const NOTE = "rounded-2xl border border-line bg-surface px-4 py-3 text-sm leading-6 text-ink-soft";

/** "From what you follow" as a list: up to five (or `limit`) captured headlines about the companies, people and topics the reader follows. */
export function NewsSection({ limit = SHOWN }: { limit?: number }) {
  const follow = useFollow();
  const news = useNewsFollow();
  const holdings = useInvested();
  const state = useJson<NewsFile>("/demo/news.json");
  const invested = Object.entries(holdings).filter(([, h]) => (h.amount ?? 0) > 0).map(([symbol]) => symbol);
  const file = state.kind === "ready" ? state.data : null;
  const shown = file ? matchNews(file.items, follow, news, invested).slice(0, limit) : [];
  const any = followsAnything(follow, news, invested);

  return (
    <section aria-labelledby="news-title" className="mt-8" data-testid="news-section">
      <div className="flex items-baseline justify-between gap-3">
        <h2 id="news-title" className="text-sm font-semibold">
          From what you follow
        </h2>
        <Link href="/settings/following" className="inline-flex min-h-11 items-center text-xs font-medium text-accent">
          Following
        </Link>
      </div>
      {!file || file.items.length === 0 ? (
        <p className={NOTE}>Live news appears in live mode.</p>
      ) : !any ? (
        <p className={NOTE}>Follow a company, topic or person to see headlines here.</p>
      ) : shown.length === 0 ? (
        <p className={NOTE}>No headlines about what you follow in the latest capture.</p>
      ) : (
        <>
          <ul className="space-y-2.5">
            {shown.map((item) => (
              <li key={item.link} className="rounded-2xl border border-line bg-surface">
                <a href={item.link} target="_blank" rel="noopener noreferrer" className="block min-h-11 min-w-0 px-3 py-2.5">
                  <span className="line-clamp-3 break-words text-sm font-medium leading-snug">{item.headline}</span>
                  <span className="mt-1 block truncate text-xs text-ink-faint">
                    {item.source} · {whenLabel(item.time, file.captured_at)}
                  </span>
                  <span className="mt-0.5 block break-words text-xs leading-5 text-ink-faint">Because you follow: {becauseNames(item, follow, news, invested).join(", ")}</span>
                </a>
              </li>
            ))}
          </ul>
          <p className="mt-3 text-center text-sm text-ink-soft">That&apos;s everything you follow</p>
          <p className="mt-2 text-xs leading-5 text-ink-faint">Headlines come from a public news feed. Filings are from the exchange.</p>
        </>
      )}
    </section>
  );
}
