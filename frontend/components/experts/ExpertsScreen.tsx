"use client";

import { useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { ANNOUNCEMENTS, DISCLAIMER, EXPERTS, initials, SEBI_BADGE, SLOTS, type Expert } from "@/lib/experts";

function Card({ expert, onBook }: { expert: Expert; onBook: (expert: Expert) => void }) {
  return (
    <li className="rounded-2xl border border-line bg-surface p-4">
      <div className="flex items-start gap-3">
        <span aria-hidden="true" className="inline-flex size-11 shrink-0 items-center justify-center rounded-full bg-backdrop text-sm font-semibold text-ink-soft">
          {initials(expert.name)}
        </span>
        <div className="min-w-0 flex-1">
          <p className="flex flex-wrap items-center gap-x-2 gap-y-1">
            <span className="text-base font-semibold">{expert.name}</span>
            <span className="rounded bg-line px-1.5 py-0.5 text-xs font-medium text-ink-soft">Sample profile</span>
          </p>
          <p className="mt-0.5 text-xs leading-5 text-ink-soft">{expert.credential}</p>
          {expert.kind === "review" && <p className="mt-1 inline-block rounded bg-good-bg px-1.5 py-0.5 text-xs font-medium text-good">{SEBI_BADGE}</p>}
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
          <span className="font-semibold text-ink">₹{expert.price15}</span> / 15 min · <span className="font-semibold text-ink">₹{expert.price30}</span> / 30 min
        </p>
        <button type="button" onClick={() => onBook(expert)} className="min-h-11 shrink-0 rounded-full bg-accent-bg px-5 text-sm font-medium text-on-accent">
          Book
        </button>
      </div>
    </li>
  );
}

function BookingSheet({ expert, onClose }: { expert: Expert | null; onClose: () => void }) {
  const [length, setLength] = useState<15 | 30>(15);
  const [slot, setSlot] = useState<string | null>(null);
  const [done, setDone] = useState(false);

  function close() {
    setDone(false);
    setSlot(null);
    setLength(15);
    onClose();
  }

  return (
    <BottomSheet open={expert !== null} onClose={close} title={done ? "Booked (demo)" : `Book ${expert?.name ?? ""}`}>
      {expert &&
        (done ? (
          <div role="status">
            <p className="text-sm leading-6 text-ink-soft">
              Booked (demo) — no payment taken. {expert.name}, {length} minutes, {slot}.
            </p>
            <button type="button" onClick={close} className="mt-4 min-h-11 w-full rounded-full border border-line text-sm font-medium">
              Done
            </button>
          </div>
        ) : (
          <div>
            <div role="radiogroup" aria-label="Session length" className="grid grid-cols-2 gap-1 rounded-full bg-line p-1">
              {([15, 30] as const).map((m) => (
                <button
                  key={m}
                  type="button"
                  role="radio"
                  aria-checked={length === m}
                  onClick={() => setLength(m)}
                  className={`min-h-11 rounded-full text-sm font-medium ${length === m ? "bg-surface font-semibold text-accent shadow-sm" : "text-ink-soft"}`}
                >
                  {m} min · ₹{m === 15 ? expert.price15 : expert.price30}
                </button>
              ))}
            </div>
            <p className="mt-4 text-xs font-medium text-ink-faint">Pick a slot</p>
            <ul className="mt-2 grid grid-cols-1 gap-2" aria-label="Slots">
              {SLOTS.map((s) => (
                <li key={s}>
                  <button
                    type="button"
                    aria-pressed={slot === s}
                    onClick={() => setSlot(s)}
                    className={`min-h-11 w-full rounded-xl border px-4 text-left text-sm ${slot === s ? "border-accent font-semibold text-accent" : "border-line text-ink-soft"}`}
                  >
                    {s}
                  </button>
                </li>
              ))}
            </ul>
            <button
              type="button"
              disabled={!slot}
              onClick={() => setDone(true)}
              className="mt-4 min-h-11 w-full rounded-full bg-accent-bg text-sm font-medium text-on-accent disabled:opacity-40"
            >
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
      <section aria-labelledby="ann-title" className="mt-2">
        <h2 id="ann-title" className="text-sm font-semibold">
          Announcements
        </h2>
        <ul className="mt-2 space-y-2">
          {ANNOUNCEMENTS.map((a) => (
            <li key={a.id} className="rounded-2xl border border-line bg-section px-4 py-3">
              <p className="text-sm font-medium leading-snug">{a.title}</p>
              <p className="mt-0.5 text-xs text-ink-faint">
                {a.by} · {a.when} · Sample post
              </p>
            </li>
          ))}
        </ul>
      </section>

      <section id="explain" aria-labelledby="explain-title" className="mt-8 scroll-mt-4">
        <h2 id="explain-title" className="text-lg font-semibold tracking-tight">
          Explain my alert
        </h2>
        <p className="mt-0.5 text-xs leading-5 text-ink-faint">Verified experts. Explains filings and concepts. No views on individual stocks.</p>
        <ul className="mt-3 space-y-3">
          {explain.map((e) => (
            <Card key={e.id} expert={e} onBook={setBooking} />
          ))}
        </ul>
      </section>

      <section id="review" aria-labelledby="review-title" className="mt-8 scroll-mt-4">
        <h2 id="review-title" className="text-lg font-semibold tracking-tight">
          Portfolio Review
        </h2>
        <p className="mt-0.5 text-xs leading-5 text-ink-faint">SEBI-registered advisers only.</p>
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
