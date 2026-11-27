"use client";

import { useState } from "react";
import { PlanBadge } from "@/components/PlanBadge";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { REVIEW_NOTE } from "@/lib/experts";
import { backToFree, choosePlan, closeUpgrade, isCollegeEmail, LIMITS, NO_PAYMENT, showToast, TOPUPS, usePlan, type Reason, type SessionKind, type Tier } from "@/lib/plan";

const TITLE: Record<Reason, string> = {
  invested: "Track more companies with Plus",
  follows: "Follow more with Plus",
  questions: "Ask more with Plus",
  lines: "Set your own lines with Plus",
  booking: "Book an expert session",
  plans: "Plans",
};

const WHY: Record<Reason, string> = {
  invested: `Free covers ${LIMITS.free.stocks} stocks. Plus covers ${LIMITS.plus.stocks}.`,
  follows: `Free covers ${LIMITS.free.follows} follows. Plus covers ${LIMITS.plus.follows}.`,
  questions: `Free covers ${LIMITS.free.questions} AI questions a day. Plus covers ${LIMITS.plus.questions}.`,
  lines: "Free keeps the default values. Plus and Pro let you set your own, such as ±3% or 1.5×.",
  booking: "Your plan has no session left for this. Book one on its own, or pick a plan that includes sessions.",
  plans: "Nothing is charged in this demo.",
};

const CARDS: { tier: Tier; price: string; yearly?: string; items: string[] }[] = [
  { tier: "free", price: "₹0", items: ["4 stocks, 5 follows", "3 AI questions a day", "Default alert lines", "Daily digest"] },
  {
    tier: "plus",
    price: "₹249/mo",
    yearly: "or ₹2,499/yr · 2 months free",
    items: ["15 stocks, 25 follows", "25 AI questions a day", "Custom alert lines", "Instant alerts", "1 “Explain my alert” expert session (15 min) a month"],
  },
  {
    tier: "pro",
    price: "₹799/mo",
    yearly: "or ₹7,999/yr · 2 months free",
    items: ["Unlimited stocks and follows (fair use)", "Unlimited AI questions (fair use)", "Promised-vs-delivered deep research", "Data export", "2 expert sessions (30 min) a month, including 1 Portfolio Review with a SEBI-registered adviser"],
  },
];

function Cards() {
  const plan = usePlan();
  return (
    <ul className="no-scrollbar -mx-4 mt-3 flex snap-x snap-mandatory scroll-px-4 gap-3 overflow-x-auto overscroll-x-contain px-4 py-2" aria-label="Plans" data-testid="plan-cards">
      {CARDS.map(({ tier, price, yearly, items }) => (
        <li key={tier} className={`card flex w-[78%] shrink-0 snap-start flex-col p-3 ${tier === "plus" ? "border-2 border-accent bg-accent-soft/40" : ""}`}>
          <p className="flex items-center justify-between gap-2">
            <PlanBadge tier={tier} />
            {tier === "plus" && <span className="rounded-full bg-accent-bg px-2 py-0.5 text-xs font-semibold text-on-accent">Most popular</span>}
          </p>
          <p className="mt-2 text-title font-semibold">{price}</p>
          <p className="min-h-[1.125rem] text-xs text-ink-faint">{yearly}</p>
          <ul className="mt-2 space-y-1 text-sm text-ink-soft">
            {items.map((item) => (
              <li key={item}>✓ {item}</li>
            ))}
          </ul>
          {tier === "pro" && <p className="mt-2 text-xs leading-5 text-ink-faint">Portfolio Review: {REVIEW_NOTE}</p>}
          <div className="mt-auto space-y-2 pt-3">
            {plan.tier === tier ? (
              <p className="flex min-h-11 items-center justify-center text-sm font-semibold text-ink-soft">Your plan</p>
            ) : tier === "free" ? (
              <button type="button" onClick={backToFree} className="btn-secondary w-full">
                Back to Free
              </button>
            ) : (
              <button type="button" onClick={() => choosePlan(tier)} className={`${tier === "plus" ? "btn-primary" : "btn-secondary"} w-full`}>
                Choose {LIMITS[tier].name} (demo)
              </button>
            )}
            {tier === "pro" && plan.tier !== "pro" && (
              <button type="button" onClick={() => choosePlan("pro", { trial: true })} className="btn-secondary w-full">
                7-day Pro trial (demo)
              </button>
            )}
          </div>
        </li>
      ))}
    </ul>
  );
}

function Student() {
  const [email, setEmail] = useState("");
  const [refused, setRefused] = useState(false);
  return (
    <form
      className="card mt-3 p-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (isCollegeEmail(email)) choosePlan("plus", { student: true });
        else setRefused(true);
      }}
    >
      <p className="text-sm font-semibold">Student plan: Plus at ₹99/mo</p>
      <label htmlFor="college-email" className="mt-1 block text-xs text-ink-faint">
        With a college email (demo). It is not kept or sent.
      </label>
      <div className="mt-2 flex gap-2">
        <input
          id="college-email"
          type="email"
          autoComplete="off"
          value={email}
          placeholder="you@college.ac.in"
          onChange={(event) => {
            setEmail(event.target.value);
            setRefused(false);
          }}
          className="min-h-11 w-full min-w-0 rounded-button border border-line bg-surface px-3 text-base"
        />
        <button type="submit" className="btn-secondary shrink-0">
          Apply
        </button>
      </div>
      {refused && (
        <p role="alert" className="mt-1 text-xs text-watch">
          Use a college address ending in .edu, .edu.in or .ac.in.
        </p>
      )}
    </form>
  );
}

/** Mounted once in the layout: the plans sheet (the paywall and the Plans screen) and the small toast after a demo purchase. */
export function PlanHost() {
  const plan = usePlan();
  return (
    <>
      <BottomSheet open={plan.sheet} onClose={closeUpgrade} title={TITLE[plan.reason]}>
        <p className="text-sm leading-6 text-ink-soft">{WHY[plan.reason]}</p>
        {plan.topUp && (
          <button
            type="button"
            onClick={() => {
              plan.topUp?.run();
              closeUpgrade();
            }}
            className="btn-primary mt-3 min-h-12 w-full"
          >
            Book one session {TOPUPS[plan.topUp.kind].price} (demo)
          </button>
        )}
        <Cards />

        <section aria-label="Single sessions" className="card mt-2 p-3">
          <p className="text-sm font-semibold">Single sessions</p>
          <ul className="mt-1 space-y-1 text-sm text-ink-soft">
            {(Object.keys(TOPUPS) as SessionKind[]).map((kind) => (
              <li key={kind} className="flex justify-between gap-3">
                <span>
                  {TOPUPS[kind].label}, {TOPUPS[kind].minutes} min
                </span>
                <span className="font-semibold text-ink">{TOPUPS[kind].price}</span>
              </li>
            ))}
          </ul>
          <p className="mt-2 text-xs leading-5 text-ink-faint">Portfolio Review: {REVIEW_NOTE}</p>
          <p className="mt-1 text-xs leading-5 text-ink-faint">Your sessions roll over: unused ones carry forward 1 month.</p>
        </section>

        <Student />

        <section aria-label="Invite a friend" className="card mt-3 p-3">
          <p className="text-sm font-semibold">Invite a friend — you both get 1 free session</p>
          <button type="button" onClick={() => showToast("Demo — no invite was sent")} className="btn-secondary mt-2 w-full">
            Invite (demo)
          </button>
        </section>

        <button type="button" onClick={closeUpgrade} className="btn-secondary mt-4 w-full">
          Close
        </button>
        <p className="mt-2 text-center text-xs text-ink-faint">All purchases {NO_PAYMENT}.</p>
      </BottomSheet>
      {plan.toast && (
        <div role="status" className="fixed inset-x-0 bottom-24 z-[90] mx-auto w-fit max-w-[90%] rounded-full bg-ink px-4 py-2 text-center text-sm font-medium text-page shadow-card">
          {plan.toast}
        </div>
      )}
    </>
  );
}
