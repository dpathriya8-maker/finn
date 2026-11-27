"use client";

import { useId, type ReactNode } from "react";
import { DataAsOf } from "@/components/DataAsOf";
import { WindowButton } from "@/components/WindowButton";
import { highlightsTitle, windowLabel } from "@/lib/brief";
import { useWindow } from "@/lib/useWindow";

/**
 * The heading of a screen that looks back over a time window (Alerts and the filing lists): the title, one sliders button that
 * opens the window in a bottom sheet (the thumb zone), and what is being shown under it. One setting (`windowHours` in settings
 * storage), so a change on any screen is the change on all of them. With no `title` it is "Today's Highlights", or
 * "Highlights: last 3 days".
 *
 * Counted from the data's own time, never the device clock. If the data is more than a day older than the device's clock the title
 * becomes "Latest highlights" (`staleTitle`) and the first line is "Data as of ...", so an old file is never passed off as today.
 * On the filing lists (`widen`), while the reader has not picked a window and the default holds nothing material, it looks back
 * further; the list says why under the heading.
 */
export function WindowHeader({
  title,
  staleTitle = "Latest highlights",
  widen = false,
  above,
  children,
}: {
  title?: string;
  staleTitle?: string;
  widen?: boolean;
  above?: ReactNode;
  children?: ReactNode;
}) {
  const win = useWindow(widen);
  const titleId = useId();
  const showing = `Showing the last ${windowLabel(win.hours)}`;

  return (
    <section aria-labelledby={titleId} className="pt-2">
      {above}
      <div className="flex items-start justify-between gap-3">
        <h1 id={titleId} className="min-w-0 text-title font-semibold tracking-tight">
          {win.stale ? staleTitle : (title ?? highlightsTitle(win.hours))}
        </h1>
        <WindowButton hours={win.hours} />
      </div>
      {win.stale ? (
        <>
          <div className="mt-0.5 text-xs" data-testid="data-as-of">
            <DataAsOf stale />
          </div>
          <p className="text-xs text-ink-faint">{showing} before then</p>
        </>
      ) : (
        <>
          <p className="mt-0.5 text-xs text-ink-faint">{showing}</p>
          <div className="text-xs text-ink-soft" data-testid="data-as-of">
            <DataAsOf />
          </div>
        </>
      )}
      {children}
    </section>
  );
}
