"use client";

import { useRef } from "react";
import { useBriefPrices } from "@/components/brief/PricesContext";
import { TONE } from "@/components/brief/tone";
import { Avatar } from "@/components/ui/Price";
import type { CompanyGroup } from "@/lib/brief";
import { formatPrice } from "@/lib/format";
import { filingHeadline, shortName } from "@/lib/headline";
import { shortCategory } from "@/lib/labels";
import { moveLook, priceView } from "@/lib/prices";
import { useSeen } from "@/lib/reviewed";

const MOVE = { good: "text-good", bad: "text-bad", flat: "text-ink-faint" } as const;

/**
 * A company on a shelf: initials, name, what changed (its most important filing), the latest day's price move on the right,
 * and the source. Tapping it opens the whole card in a bottom sheet. A risk or watch item keeps its coloured edge and its word.
 */
export function StockCard({ group, open, onOpen, watch }: { group: CompanyGroup; open: boolean; onOpen: () => void; watch: boolean }) {
  const ref = useRef<HTMLElement>(null);
  useSeen(
    ref,
    group.items.map((item) => item.id),
    watch,
  );
  const { sessions, generatedAt } = useBriefPrices(group.symbol);
  const view = priceView(sessions, generatedAt);
  const move = view ? moveLook(view.changePct) : null;
  const top = group.items[0];
  const tone = TONE[top.tone];
  const name = shortName(group.company);
  const more = group.items.length - 1;

  return (
    <article ref={ref} aria-label={name} className={`card flex h-full min-w-0 flex-col overflow-hidden border-l-[3px] ${top.tone === "neutral" ? "border-l-line" : tone.border}`}>
      <button type="button" aria-haspopup="dialog" aria-expanded={open} onClick={onOpen} className="block w-full min-w-0 flex-1 p-3 pb-1 text-left">
        <span className="flex min-w-0 items-start gap-2">
          <Avatar symbol={group.symbol} name={group.company} size={36} />
          <span className="line-clamp-2 min-w-0 flex-1 break-words text-name font-medium">{name}</span>
          {view && move && (
            <span className="relative shrink-0 text-right tabular-nums">
              <span className={`block text-sm font-semibold ${MOVE[move.tone]}`}>
                <span className="sr-only">{move.tone === "good" ? "up " : move.tone === "bad" ? "down " : "flat "}</span>
                {move.text}
              </span>
              <span className="block text-xs text-ink-faint">{formatPrice(view.close)}</span>
            </span>
          )}
        </span>
        <span className="mt-2 line-clamp-2 break-words text-sm text-ink">{filingHeadline(top)}</span>
      </button>
      <div className="flex min-w-0 items-center gap-2 px-3 text-xs text-ink-faint">
        {tone.tag && <span className={`shrink-0 rounded-full px-2 font-medium ${tone.chip}`}>{tone.tag}</span>}
        <span className="min-w-0 flex-1 truncate">
          {shortCategory(top)}
          {more > 0 ? ` · +${more} more` : ""}
        </span>
        {top.url && (
          <a href={top.url} target="_blank" rel="noopener noreferrer" aria-label={`${name}: open the ${top.source.toUpperCase()} filing`} className="inline-flex min-h-11 min-w-11 shrink-0 items-center justify-end font-medium text-accent">
            {top.source.toUpperCase()} ↗
          </a>
        )}
        {!top.url && <span className="min-h-11" aria-hidden="true" />}
      </div>
    </article>
  );
}
