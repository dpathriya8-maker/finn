"use client";

import Link from "next/link";
import { useState } from "react";
import { PlanBadge } from "@/components/PlanBadge";
import { RangeSetting, SwitchRow } from "@/components/settings/controls";
import { PersonIcon } from "@/components/ui/Icons";
import { filingAlerts, signalAlerts } from "@/lib/alerts";
import { windowLabel } from "@/lib/brief";
import { avatarClass } from "@/lib/headline";
import { useInvested } from "@/lib/invested";
import { CASE_URL } from "@/lib/links";
import { restartOnboarding } from "@/lib/onboarding";
import { backToFree, LIMITS, openUpgrade, requireCustomLines, usePlan, type Tier } from "@/lib/plan";
import { usePortfolioBrief } from "@/lib/portfolio";
import { nameInitials, setProfileName, useProfileName } from "@/lib/profile";
import { setAlertCategory, setLine, updateSettings, useSettings } from "@/lib/settings";
import type { AppConfig } from "@/lib/types";
import { useJson } from "@/lib/useJson";
import { BRAND_NAME } from "@/lib/brand";

const WHY_LINES = ["Only what changed in your stocks", "Risks first", "Every number links its source", "Your thresholds, your control", "A feed that ends"];

/**
 * Who you are, without an account: an initials circle, an optional name and the plan. The name lives in this browser only. The
 * field keeps its own draft while you type (so a space between two words survives), and saves the tidied name as you go.
 */
function Profile({ tier }: { tier: Tier }) {
  const name = useProfileName();
  const [draft, setDraft] = useState<string | null>(null);
  const shown = draft ?? name;
  const initials = nameInitials(shown);

  return (
    <section aria-label="Your profile" className="card flex items-center gap-4 p-4">
      <span className={`inline-flex size-14 shrink-0 items-center justify-center rounded-full text-lg font-semibold ${initials ? avatarClass(shown) : "bg-line text-ink-soft"}`} aria-hidden="true">
        {initials || <PersonIcon size={26} />}
      </span>
      <div className="min-w-0 flex-1">
        <div className="flex items-center justify-between gap-2">
          <label htmlFor="your-name" className="text-sm font-medium">
            Your name
          </label>
          <PlanBadge tier={tier} />
        </div>
        <input
          id="your-name"
          type="text"
          value={shown}
          maxLength={40}
          autoComplete="off"
          autoCapitalize="words"
          enterKeyHint="done"
          placeholder="Optional"
          onChange={(event) => {
            setDraft(event.target.value);
            setProfileName(event.target.value);
          }}
          onBlur={() => setDraft(null)}
          className="mt-1.5 min-h-11 w-full min-w-0 rounded-button border border-line bg-page px-3 text-base"
        />
      </div>
    </section>
  );
}

function LinkRow({ href, title, hint }: { href: string; title: string; hint: string }) {
  return (
    <Link href={href} className="card mt-3 flex min-h-14 items-center justify-between gap-3 px-4 py-2">
      <span className="min-w-0">
        <span className="block text-sm font-semibold">{title}</span>
        <span className="block text-xs text-ink-faint">{hint}</span>
      </span>
      <span aria-hidden="true" className="text-tertiary">
        ›
      </span>
    </Link>
  );
}

/** The three lines, their values, and which filings count. Changes apply at once. */
function AlertLines() {
  const brief = usePortfolioBrief();
  const configState = useJson<AppConfig>("/data/config.json");
  const config = configState.kind === "ready" ? configState.data : null;
  const settings = useSettings(config);
  const plan = usePlan();
  if (!config) return <p className="mt-2 text-sm text-ink-soft">{configState.kind === "error" ? "Your alert lines could not be loaded." : "Loading…"}</p>;
  const signals = brief.kind === "ready" ? signalAlerts(brief.data, settings).length : null;
  const filings = brief.kind === "ready" ? filingAlerts(brief.data, settings).length : null;
  const categories = [...config.categories].sort((a, b) => b.weight - a.weight);

  return (
    <>
      <div className="card mt-3 divide-y divide-divider">
        <SwitchRow label={`Price move beyond ±${settings.priceMovePct}%`} checked={settings.priceLineOn} onChange={(on) => setLine("price", on)} />
        <SwitchRow label={`Volume above ${settings.volumeMultiple}× the ${config.defaults.volume_lookback_days}-day average`} checked={settings.volumeLineOn} onChange={(on) => setLine("volume", on)} />
        <SwitchRow label="New filings" checked={settings.filingsLineOn} onChange={(on) => setLine("filings", on)} />
      </div>
      <h3 className="mt-4 flex items-baseline gap-2 text-sm font-semibold">
        Your own values
        {!LIMITS[plan.tier].customLines && <span className="rounded-full bg-teal-bg px-1.5 py-0.5 text-xs font-medium text-teal">Plus</span>}
      </h3>
      <div className="card mt-2 divide-y divide-divider">
        <RangeSetting
          id="price-move"
          label="Price move"
          unit="%"
          min={1}
          max={15}
          step={0.5}
          value={settings.priceMovePct}
          defaultValue={config.defaults.price_move_pct}
          hint={`Alert when a stock closes more than ${settings.priceMovePct}% up or down on the day.`}
          onChange={(priceMovePct) => requireCustomLines() && updateSettings({ priceMovePct })}
        />
        <RangeSetting
          id="volume-multiple"
          label="Volume"
          unit="×"
          min={1.5}
          max={10}
          step={0.5}
          value={settings.volumeMultiple}
          defaultValue={config.defaults.volume_multiple}
          hint={`Alert when more than ${settings.volumeMultiple} times the usual number of shares trade.`}
          onChange={(volumeMultiple) => requireCustomLines() && updateSettings({ volumeMultiple })}
        />
      </div>
      <details className="card mt-2">
        <summary className="flex min-h-12 cursor-pointer items-center px-4 text-sm font-medium">Which filings count</summary>
        <div className="divide-y divide-divider border-t border-divider">
          {categories.map((c) => (
            <SwitchRow key={c.id} label={c.label} hint={c.why} checked={settings.alertCategories[c.id] ?? c.default_alert} onChange={(on) => setAlertCategory(c.id, on, c.default_alert)} />
          ))}
        </div>
      </details>
      {signals !== null && filings !== null && (
        <p className="mt-2 rounded-button bg-muted px-3 py-2 text-sm leading-6" role="status" data-testid="preview">
          With these lines, <strong>{signals}</strong> price or volume {signals === 1 ? "alert" : "alerts"} and <strong>{filings}</strong> {filings === 1 ? "filing" : "filings"} in the last{" "}
          {windowLabel(settings.windowHours)}.
        </p>
      )}
    </>
  );
}

export function YouScreen() {
  const holdings = useInvested();
  const plan = usePlan();
  const count = Object.keys(holdings).length;
  const limit = LIMITS[plan.tier].stocks;
  const planName = `${LIMITS[plan.tier].name}${plan.trialEnds ? " trial" : plan.student ? " student" : ""}${plan.tier === "free" ? "" : " (demo)"}`;

  return (
    <div>
      <Profile tier={plan.tier} />

      <section aria-label="Your plan" className="card mt-3 px-4 py-3">
        <p className="text-sm font-semibold">{planName} plan</p>
        <p className="text-xs text-ink-faint">{Number.isFinite(limit) ? `${count} of ${limit} holdings` : `${count} holdings · unlimited (fair use)`}</p>
        <div className="mt-2 flex gap-2">
          <button type="button" onClick={() => openUpgrade("plans")} className="btn-primary flex-1">
            {plan.tier === "pro" ? "See plans" : "Upgrade"}
          </button>
          {plan.tier !== "free" && (
            <button type="button" onClick={backToFree} className="btn-secondary flex-1">
              Back to Free
            </button>
          )}
        </div>
      </section>

      <LinkRow href="/settings/investments" title="My investments" hint={count > 0 ? `${count} ${count === 1 ? "company" : "companies"} added` : "Add the companies you hold"} />
      <LinkRow href="/settings/following" title="Following" hint="Companies, topics, people and news sources" />

      <section id="lines" aria-labelledby="lines-title" className="mt-8 scroll-mt-4">
        <h2 id="lines-title" className="text-heading font-semibold tracking-tight">
          Your alert lines
        </h2>
        <AlertLines />
      </section>

      <section id="why" aria-labelledby="why-title" className="mt-8 scroll-mt-4">
        <h2 id="why-title" className="text-heading font-semibold tracking-tight">
          Why {BRAND_NAME}
        </h2>
        <ul className="mt-3 space-y-2">
          {WHY_LINES.map((line) => (
            <li key={line} className="card px-4 py-3 text-sm font-medium">
              {line}
            </li>
          ))}
        </ul>
        <p className="mt-3 text-xs leading-5 text-ink-faint">{BRAND_NAME} shares factual information from company filings. It does not give investment advice.</p>
        <a href={CASE_URL} target="_blank" rel="noopener noreferrer" className="btn-secondary mt-3 w-full">
          Read the case
        </a>
      </section>

      <button type="button" onClick={restartOnboarding} className="btn-secondary mt-8 w-full">
        Restart onboarding
      </button>
    </div>
  );
}
