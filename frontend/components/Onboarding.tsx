"use client";

import { useRouter } from "next/navigation";
import { useState } from "react";
import { toggleFollow, useFollow } from "@/lib/follow";
import { shortName } from "@/lib/headline";
import { finishOnboarding, useOnboarded } from "@/lib/onboarding";
import { FREE_FOLLOW_LIMIT } from "@/lib/plan";
import type { AppConfig, Brief } from "@/lib/types";
import { useJson } from "@/lib/useJson";

/**
 * First visit only. Step 1: pick your stocks. Step 2: the three default lines, already on. Then straight to the Brief.
 * "Skip" is always there. It covers the whole screen, so it is mounted once in the layout.
 */
export function Onboarding() {
  const done = useOnboarded();
  const router = useRouter();
  const follow = useFollow();
  const [step, setStep] = useState<1 | 2>(1);
  const brief = useJson<Brief>(done ? null : "/data/brief.json");
  const config = useJson<AppConfig>(done ? null : "/data/config.json");
  if (done) return null;

  const companies = brief.kind === "ready" ? brief.data.companies : [];
  const defaults = config.kind === "ready" ? config.data.defaults : { price_move_pct: 5, volume_multiple: 2, volume_lookback_days: 20 };

  function finish() {
    finishOnboarding();
    router.push("/");
  }

  const lines = [
    `Price move beyond ±${defaults.price_move_pct}%`,
    `Volume above ${defaults.volume_multiple}× the ${defaults.volume_lookback_days}-day average`,
    "New filings",
  ];

  return (
    <div role="dialog" aria-modal="true" aria-labelledby="onb-title" className="fixed inset-0 z-[70] flex justify-center bg-page">
      <div className="flex w-full max-w-[430px] flex-col overflow-y-auto px-5 pb-8 pt-[max(1.25rem,env(safe-area-inset-top))]">
        <div className="flex min-h-11 items-center justify-between">
          <p className="text-xs font-medium text-ink-faint">Step {step} of 2</p>
          <button type="button" onClick={finish} className="inline-flex min-h-11 items-center px-2 text-sm font-medium text-ink-soft">
            Skip
          </button>
        </div>

        {step === 1 ? (
          <>
            <h1 id="onb-title" className="mt-2 text-2xl font-semibold tracking-tight">
              Pick your stocks
            </h1>
            <p className="mt-1 text-sm leading-6 text-ink-soft">FINN tells you what changed in them. Free covers {FREE_FOLLOW_LIMIT}.</p>
            {companies.length === 0 ? (
              <div className="mt-6 h-40 animate-pulse rounded-2xl bg-line" aria-label="Loading companies" />
            ) : (
              <ul className="mt-5 flex flex-wrap gap-2" aria-label="Stocks">
                {companies.map((c) => {
                  const on = follow.companies.includes(c.symbol);
                  return (
                    <li key={c.symbol}>
                      <button
                        type="button"
                        aria-pressed={on}
                        onClick={() => toggleFollow("companies", c.symbol)}
                        className={`inline-flex min-h-11 items-center rounded-full border px-3.5 text-sm font-medium ${on ? "border-accent bg-accent-bg text-on-accent" : "border-line bg-surface text-ink-soft"}`}
                      >
                        {shortName(c.name)}
                      </button>
                    </li>
                  );
                })}
              </ul>
            )}
            <button type="button" onClick={() => setStep(2)} className="mt-8 min-h-12 w-full rounded-full bg-accent-bg text-sm font-semibold text-on-accent">
              Next{follow.companies.length > 0 ? ` · ${follow.companies.length} picked` : ""}
            </button>
          </>
        ) : (
          <>
            <h1 id="onb-title" className="mt-2 text-2xl font-semibold tracking-tight">
              Three lines are on
            </h1>
            <p className="mt-1 text-sm leading-6 text-ink-soft">You hear about a stock when one of these is crossed. You can change them later in You.</p>
            <ul className="mt-5 divide-y divide-line rounded-2xl border border-line bg-surface" aria-label="Default lines">
              {lines.map((l) => (
                <li key={l} className="flex min-h-14 items-center justify-between gap-3 px-4 py-2 text-sm font-medium">
                  <span className="min-w-0">{l}</span>
                  <span className="shrink-0 rounded-full bg-good-bg px-2.5 py-0.5 text-xs font-semibold text-good">On</span>
                </li>
              ))}
            </ul>
            <button type="button" onClick={finish} className="mt-8 min-h-12 w-full rounded-full bg-accent-bg text-sm font-semibold text-on-accent">
              Go to my Brief
            </button>
            <button type="button" onClick={() => setStep(1)} className="mt-2 min-h-11 w-full rounded-full border border-line text-sm font-medium">
              Back
            </button>
          </>
        )}
      </div>
    </div>
  );
}
