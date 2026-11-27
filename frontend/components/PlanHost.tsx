"use client";

import { BottomSheet } from "@/components/ui/BottomSheet";
import { closeUpgrade, FREE_FOLLOW_LIMIT, FREE_INVESTED_LIMIT, startPro, usePlan } from "@/lib/plan";

const WHY = {
  invested: `Free covers ${FREE_INVESTED_LIMIT} invested stocks. Pro has no limit.`,
  follows: `Free covers ${FREE_FOLLOW_LIMIT} follows. Pro has no limit.`,
  lines: "Free keeps the default values. Pro lets you set your own, such as ±3% or 1.5×.",
  plans: "Two plans. Nothing is charged in this demo.",
} as const;

const FREE = [`${FREE_INVESTED_LIMIT} invested stocks`, `${FREE_FOLLOW_LIMIT} follows`, "Daily digest", "3 default lines, on or off", "Choose which filings alert you"];
const PRO = ["Unlimited invested stocks and follows", "Custom line values (±3%, 1.5×)", "Instant alerts", "Promised-vs-delivered research"];

function Plan({ name, price, note, items, tone }: { name: string; price: string; note?: string; items: string[]; tone: "free" | "pro" }) {
  return (
    <section aria-label={name} className={`rounded-2xl border p-4 ${tone === "pro" ? "border-accent" : "border-line"}`}>
      <h3 className="flex items-baseline justify-between gap-2 text-sm font-semibold">
        {name}
        <span className="text-base">{price}</span>
      </h3>
      {note && <p className="text-right text-xs text-ink-faint">{note}</p>}
      <ul className="mt-2 space-y-1 text-sm text-ink-soft">
        {items.map((i) => (
          <li key={i}>✓ {i}</li>
        ))}
      </ul>
    </section>
  );
}

/** Mounted once in the layout: the Free vs Pro sheet and the small toast that follows "Start Pro (demo)". */
export function PlanHost() {
  const plan = usePlan();
  return (
    <>
      <BottomSheet open={plan.sheet} onClose={closeUpgrade} title="Free or Pro">
        <p className="text-sm leading-6 text-ink-soft">{WHY[plan.reason]}</p>
        <div className="mt-3 space-y-3">
          <Plan name="Free" price="₹0" items={FREE} tone="free" />
          <Plan name="Pro" price="₹99/mo" note="or ₹999/yr" items={PRO} tone="pro" />
        </div>
        <button type="button" onClick={startPro} className="mt-4 min-h-12 w-full rounded-full bg-accent-bg text-sm font-semibold text-on-accent">
          Start Pro (demo)
        </button>
        <button type="button" onClick={closeUpgrade} className="mt-2 min-h-11 w-full rounded-full border border-line text-sm font-medium">
          Stay on Free
        </button>
        <p className="mt-2 text-center text-xs text-ink-faint">Demo only. No payment is taken.</p>
      </BottomSheet>
      {plan.toast && (
        <div role="status" className="fixed inset-x-0 bottom-24 z-[90] mx-auto w-fit max-w-[90%] rounded-full bg-ink px-4 py-2 text-sm font-medium text-page shadow-lg">
          {plan.toast}
        </div>
      )}
    </>
  );
}
