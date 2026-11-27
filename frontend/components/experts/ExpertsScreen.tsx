"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { avatarClass } from "@/lib/headline";
import { ANNOUNCEMENTS, DISCLAIMER, EXPERTS, initials, REVIEW_NOTE, SEBI_BADGE, SLOTS, type Expert } from "@/lib/experts";
import { LIMITS, NO_PAYMENT, openUpgrade, sessionsLeft, TOPUPS, usePlan, spendSession } from "@/lib/plan";

function Card({ expert, onBook }: { expert: Expert; onBook: (expert: Expert) => void }) {
  return (
    <li className="card p-4">
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className={`${avatarClass(expert.name)} inline-flex size-11 shrink-0 items-center justify-center rounded-full text-sm font-semibold`}>
          {initials(expert.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-base font-semibold">{expert.name}</span>
            <span className="rounded-full bg-line px-1.5 py-0.5 text-xs font-medium text-ink-soft">Sample profile</span>
          </p>
          <p className="mt-0.5 text-xs leading-5 text-ink-soft">{expert.credential}</p>
          {expert.kind === "review" && (
            <p className="mt-1 inline-flex items-center gap-1 rounded-full bg-good-bg px-1.5 py-0.5 text-xs font-medium text-good">
              <span aria-hidden="true">✓</span> {SEBI_BADGE}
            </p>
          )}
        </div>
      </div>
      <p className="mt-3 text-sm leading-6 text-ink-soft">{expert.about}</p>
      <dl className="mt-3 grid grid-cols-3 gap-2 text-xs">
        <div>
          <dt className="text-ink-faint">Experience</dt>
          <dd className="font-semibold">{expert.years} years</dd>
        </div>
        <div>
          <dt className="text-ink-faint">Sessions done</dt>
          <dd className="font-semibold">{expert.sessions}</dd>
        </div>
        <div>
          <dt className="text-ink-faint">Response</dt>
          <dd className="font-semibold">{expert.response.replace("Replies ", "")}</dd>
        </div>
      </dl>
      <div className="mt-3 flex items-center justify-between gap-3">
        <p className="text-sm text-ink-soft">
          <span className="font-semibold text-ink">{TOPUPS[expert.kind].price}</span> / {TOPUPS[expert.kind].minutes} min
        </p>
        <button type="button" onClick={() => onBook(expert)} className="btn-primary shrink-0">
          Book
        </button>
      </div>
    </li>
  );
}

function BookingSheet({ expert, onClose }: { expert: Expert | null; onClose: () => void }) {
  const plan = usePlan();
  const [slot, setSlot] = useState<string | null>(null);
  const [done, setDone] = useState<{ note: string; minutes: number } | null>(null);
  const kind = expert?.kind ?? "explain";
  const left = expert ? sessionsLeft(kind) : 0;
  const minutes = left > 0 && kind === "explain" ? LIMITS[plan.tier].explainMinutes : TOPUPS[kind].minutes;

  function close() {
    setDone(null);
    setSlot(null);
    onClose();
  }

  function confirm() {
    if (left > 0) {
      spendSession(kind);
      setDone({ note: "Used 1 session from your plan.", minutes });
    } else {
      // Beyond the plan's credits: the plans sheet opens, with the single session on it.
      openUpgrade("booking", { kind, run: () => setDone({ note: `Single session ${TOPUPS[kind].price}.`, minutes }) });
    }
  }

  return (
    <BottomSheet open={expert !== null} onClose={close} title={done ? "Booked (demo)" : `Book ${expert?.name ?? ""}`}>
      {expert &&
        (done ? (
          <div role="status">
            <p className="text-sm leading-6 text-ink-soft">
              Booked {NO_PAYMENT}. {expert.name}, {done.minutes} minutes, {slot}. {done.note}
            </p>
            {kind === "review" && <p className="mt-2 text-xs leading-5 text-ink-faint">{REVIEW_NOTE}</p>}
            <button type="button" onClick={close} className="btn-secondary mt-4 w-full">
              Done
            </button>
          </div>
        ) : (
          <div>
            <p className="rounded-button bg-muted px-3 py-2 text-sm text-ink-soft" data-testid="session-cost">
              {TOPUPS[kind].label}, {minutes} min ·{" "}
              <span className="font-semibold text-ink">{left > 0 ? `included in your plan (${left} left, they roll over)` : TOPUPS[kind].price}</span>
            </p>
            {kind === "review" && <p className="mt-2 text-xs leading-5 text-ink-faint">{REVIEW_NOTE}</p>}
            <p className="mt-4 text-xs font-medium text-ink-faint">Pick a slot</p>
            <ul className="mt-2 grid grid-cols-1 gap-2" aria-label="Slots">
              {SLOTS.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    aria-pressed={slot === s}
                    onClick={() => setSlot(s)}
                    className={`min-h-11 w-full rounded-button border px-4 text-left text-sm ${slot === s ? "border-accent bg-accent-soft font-semibold text-accent" : "border-line text-ink-soft"}`}
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
            <button type="button" disabled={!slot} onClick={confirm} className="btn-primary mt-4 w-full">
              Confirm booking
            </button>
            <p className="mt-2 text-center text-xs text-ink-faint">Demo only. No payment is taken.</p>
          </div>
        ))}
    </BottomSheet>
  );
}

/** The Experts tab: an announcements board, then "Explain my alert" and "Portfolio Review". All profiles are labelled samples. */
export function ExpertsScreen() {
  const [booking, setBooking] = useState<Expert | null>(null);
  const explain = EXPERTS.filter((e) => e.kind === "explain");
  const review = EXPERTS.filter((e) => e.kind === "review");

  return (
    <div>
      <section aria-labelledby="ann-title" className="tint-announce on-tint mt-3 rounded-section p-3">
        <h2 id="ann-title" className="text-heading font-semibold">
          Announcements
        </h2>
        <ul className="mt-2 space-y-2">
          {ANNOUNCEMENTS.map((a) => (
            <li key={a.id} className="card px-4 py-3">
              <p className="text-sm font-medium leading-snug">{a.title}</p>
              <p className="mt-0.5 text-xs text-ink-faint">
                {a.by} · {a.when} · Sample post
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section id="explain" aria-labelledby="explain-title" className="tint-experts on-tint mt-4 scroll-mt-4 rounded-section p-3">
        <h2 id="explain-title" className="text-heading font-semibold tracking-tight">
          Explain my alert
        </h2>
        <p className="mt-0.5 text-xs leading-5 text-ink-faint">Verified experts. Explains filings and concepts. No views on individual stocks.</p>
        <ul className="mt-3 space-y-3">
          {explain.map((e) => (
            <Card key={e.id} expert={e} onBook={setBooking} />
          ))}
        </ul>
      </section>

      <section id="review" aria-labelledby="review-title" className="tint-experts on-tint mt-4 scroll-mt-4 rounded-section p-3">
        <h2 id="review-title" className="text-heading font-semibold tracking-tight">
          Portfolio Review
        </h2>
        <p className="mt-0.5 text-xs leading-5 text-ink-faint">{REVIEW_NOTE}</p>
        <ul className="mt-3 space-y-3">
          {review.map((e) => (
            <Card key={e.id} expert={e} onBook={setBooking} />
          ))}
        </ul>
      </section>

      <p className="mt-8 text-xs leading-5 text-ink-faint">{DISCLAIMER}</p>
      <BookingSheet key={booking?.id ?? "none"} expert={booking} onClose={() => setBooking(null)} />
    </div>
  );
}
