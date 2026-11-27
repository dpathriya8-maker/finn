"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { SlidersIcon } from "@/components/ui/Icons";
import { WINDOWS } from "@/lib/brief";
import { updateSettings } from "@/lib/settings";

const OPTIONS = [
  { hours: 24, text: "Last 24 hours" },
  { hours: 72, text: "Last 3 days" },
  { hours: 168, text: "Last 7 days" },
];

/** The sliders button and the bottom sheet that picks the time window: one setting for the Brief and Alerts. */
export function WindowButton({ hours }: { hours: number }) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        aria-label="Change the time window"
        aria-haspopup="dialog"
        onClick={() => setOpen(true)}
        className="card inline-flex size-11 shrink-0 items-center justify-center text-ink-soft"
      >
        <SlidersIcon size={20} />
      </button>
      <BottomSheet open={open} onClose={() => setOpen(false)} title="Time window">
        <div role="radiogroup" aria-label="Time window" className="space-y-2">
          {OPTIONS.map((option) => {
            const selected = option.hours === hours && WINDOWS.some((w) => w.hours === option.hours);
            return (
              <button
                key={option.hours}
                type="button"
                role="radio"
                aria-checked={selected}
                onClick={() => {
                  updateSettings({ windowHours: option.hours });
                  setOpen(false);
                }}
                className={`flex min-h-12 w-full items-center justify-between rounded-button border px-4 text-left text-sm font-medium ${selected ? "border-accent bg-accent-soft text-accent" : "border-line"}`}
              >
                {option.text}
                {selected && <span aria-hidden="true">✓</span>}
              </button>
            );
          })}
        </div>
        <p className="mt-3 text-xs text-ink-faint">One setting for the Brief and Alerts. It is also under You, in Preferences.</p>
      </BottomSheet>
    </>
  );
}
