"use client";

import { useEffect, useState } from "react";

const LINGER_MS = 3000;

/**
 * How far through the cards the reader is, stuck above the bottom nav like a goal bar. It sits in the page's flow, so at the end
 * of the page it rests below the content and covers nothing. Once everything is reviewed it says so, fades and goes.
 */
export function ReviewBar({ total, done }: { total: number; done: number }) {
  const left = total - done;
  const complete = total > 0 && left === 0;
  const [gone, setGone] = useState(false);
  const [fading, setFading] = useState(false);

  useEffect(() => {
    if (!complete) return;
    const fade = window.setTimeout(() => setFading(true), LINGER_MS);
    const remove = window.setTimeout(() => setGone(true), LINGER_MS + 600);
    return () => {
      window.clearTimeout(fade);
      window.clearTimeout(remove);
      setFading(false);
      setGone(false);
    };
  }, [complete]);

  if (total === 0 || (complete && gone)) return null;
  return (
    <div
      className={`sticky bottom-[calc(3.5rem+1px+env(safe-area-inset-bottom))] z-10 -mx-4 mt-4 transition-opacity duration-500 motion-reduce:transition-none ${fading ? "pointer-events-none opacity-0" : ""}`}
      data-testid="review-bar"
    >
      <div className="card mx-3 mb-2 overflow-hidden">
        <p role="status" className="px-3 py-2 text-center text-xs font-medium text-ink">
          {complete ? (
            <>
              <span aria-hidden="true">✓ </span>All caught up
            </>
          ) : (
            `${left} more to review, then you're all caught up`
          )}
        </p>
        <div role="progressbar" aria-label="Cards reviewed" aria-valuemin={0} aria-valuemax={total} aria-valuenow={done} className="h-1 bg-accent-soft">
          <div className="h-full bg-accent-bg transition-[width] duration-300 motion-reduce:transition-none" style={{ width: `${(done / total) * 100}%` }} />
        </div>
      </div>
    </div>
  );
}
