import Link from "next/link";
import { useId, type ReactNode } from "react";

/**
 * One section of the home: a tinted rounded box holding a row of cards that swipes. A card takes 85% of the row, so the next one
 * always shows at the edge. The last tile is "See all". A shelf with no cards is not drawn by its caller.
 */
export function Shelf({ title, count, hint, tint, seeAll, children }: { title: string; count?: number; hint: string; tint: string; seeAll: string; children: ReactNode[] }) {
  const id = useId();
  return (
    <section aria-labelledby={id} className={`on-tint mt-4 min-w-0 rounded-section py-3 ${tint}`}>
      <header className="px-3">
        <h2 id={id} className="flex items-baseline gap-2 text-heading font-semibold">
          {title}
          {count !== undefined && <span className="text-xs font-normal tabular-nums text-ink-faint">{count}</span>}
        </h2>
        <p className="text-xs text-ink-faint">{hint}</p>
      </header>
      {/* overscroll-x-contain: reaching the end of a shelf must not drag the Invested / Interested tabs along. */}
      <ul className="no-scrollbar mt-2 flex snap-x snap-mandatory scroll-px-3 gap-2 overflow-x-auto overscroll-x-contain px-3 py-1" data-testid="carousel">
        {children.map((child, i) => (
          <li key={i} className="w-[85%] shrink-0 snap-start">
            {child}
          </li>
        ))}
        <li className="w-28 shrink-0 snap-start">
          <Link href={seeAll} aria-label={`See all: ${title}`} className="card flex h-full min-h-11 items-center justify-center px-3 text-sm font-semibold text-accent">
            See all ›
          </Link>
        </li>
      </ul>
    </section>
  );
}
