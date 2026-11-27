"use client";

import { useMemo, useState } from "react";
import { BottomSheet } from "@/components/ui/BottomSheet";
import { Avatar } from "@/components/ui/Price";
import { shortName } from "@/lib/headline";
import { formatInputNumber, formatInr, parseAmountInput, parsePriceInput, quantityOf, removeHolding, saveHolding, useInvested, type Holding } from "@/lib/invested";
import { canAddInvested } from "@/lib/plan";
import { LIVE_LINE } from "@/lib/portfolio";
import { searchStocks, type EquityFile, type Listed } from "@/lib/stockSearch";
import type { Brief } from "@/lib/types";
import { useJson } from "@/lib/useJson";

const INPUT = "mt-1 min-h-11 w-full min-w-0 rounded-button border bg-surface px-3 text-right text-base tabular-nums";

/** Add or edit one company. Both numbers are optional: Save works with neither. */
function HoldingForm({ company, saved, onDone }: { company: Listed; saved: Holding | undefined; onDone: () => void }) {
  const [amount, setAmount] = useState(saved?.amount !== undefined ? String(saved.amount) : "");
  const [price, setPrice] = useState(saved?.buyPrice !== undefined ? String(saved.buyPrice) : "");
  const parsedAmount = parseAmountInput(amount);
  const parsedPrice = parsePriceInput(price);
  const quantity = quantityOf(parsedAmount.value, parsedPrice.value);
  const field = (id: string, label: string, value: string, set: (v: string) => void, valid: boolean, error: string) => (
    <div>
      <label htmlFor={id} className="block text-xs font-medium text-ink-soft">
        {label} <span className="font-normal text-ink-faint">(optional)</span>
      </label>
      <input id={id} type="text" inputMode="decimal" autoComplete="off" value={value} aria-invalid={!valid} onChange={(e) => set(e.target.value)} className={`${INPUT} ${valid ? "border-line" : "border-bad"}`} />
      {!valid && (
        <p role="alert" className="mt-1 text-xs text-bad">
          {error}
        </p>
      )}
    </div>
  );

  return (
    <form
      className="space-y-3"
      onSubmit={(event) => {
        event.preventDefault();
        if (!parsedAmount.valid || !parsedPrice.valid) return;
        saveHolding(company[0], { amount: parsedAmount.value, buyPrice: parsedPrice.value });
        onDone();
      }}
    >
      <p className="text-sm text-ink-soft">
        {company[1]} · {company[0]}
      </p>
      {field("amount", "Amount invested (₹)", amount, setAmount, parsedAmount.valid, "Enter a number of rupees")}
      {field("price", "Average purchase price (₹)", price, setPrice, parsedPrice.valid, "Enter a price above 0")}
      {quantity !== null && (
        <p className="text-sm" data-testid="quantity">
          Quantity: <span className="font-semibold">{formatInputNumber(quantity)}</span> <span className="text-xs text-ink-faint">shares, worked out from the two numbers</span>
        </p>
      )}
      <button type="submit" className="btn-primary min-h-12 w-full">
        Save
      </button>
      <p className="text-center text-xs text-ink-faint">Kept on this phone only.</p>
    </form>
  );
}

function Row({ company, holding, hasData, onEdit }: { company: Listed; holding: Holding; hasData: boolean; onEdit: () => void }) {
  const [menu, setMenu] = useState(false);
  const [symbol, name] = company;
  return (
    <li className="card p-3">
      <div className="flex items-center gap-3">
        <button type="button" onClick={onEdit} aria-label={`Edit ${name}`} className="flex min-h-11 min-w-0 flex-1 items-center gap-3 text-left">
          <Avatar symbol={symbol} name={name} />
          <span className="min-w-0">
            <span className="block truncate text-sm font-semibold">{shortName(name)}</span>
            <span className="block text-xs text-ink-faint">{symbol}</span>
          </span>
        </button>
        <button type="button" aria-label={`More for ${name}`} aria-expanded={menu} onClick={() => setMenu((v) => !v)} className="inline-flex size-11 shrink-0 items-center justify-center rounded-full text-lg text-ink-soft">
          ⋯
        </button>
      </div>
      <dl className="mt-2 grid grid-cols-2 gap-3 text-xs">
        <div>
          <dt className="text-ink-faint">Amount invested</dt>
          <dd className="text-sm font-semibold">{holding.amount !== undefined ? formatInr(holding.amount) : "Not added"}</dd>
        </div>
        <div>
          <dt className="text-ink-faint">Average purchase price</dt>
          <dd className="text-sm font-semibold">{holding.buyPrice !== undefined ? `₹${formatInputNumber(holding.buyPrice)}` : "Not added"}</dd>
        </div>
      </dl>
      {!hasData && <p className="mt-2 text-xs leading-5 text-ink-faint">{LIVE_LINE}</p>}
      {menu && (
        <button type="button" onClick={() => removeHolding(symbol)} className="btn-secondary mt-2 w-full">
          Remove
        </button>
      )}
    </li>
  );
}

/** My investments: search every NSE company, add the ones you hold, edit or remove them. Kept on this phone. */
export function InvestmentsScreen() {
  const list = useJson<EquityFile>("/nse-equities.json");
  const portfolio = useJson<Brief>("/data/brief.json");
  const research = useJson<Brief>("/data/research_brief.json");
  const holdings = useInvested();
  const [query, setQuery] = useState("");
  const [editing, setEditing] = useState<Listed | null>(null);

  const companies = useMemo(() => (list.kind === "ready" ? list.data.companies : []), [list]);
  const results = useMemo(() => searchStocks(companies, query), [companies, query]);
  const nameOf = useMemo(() => new Map(companies), [companies]);
  const withData = new Set([portfolio, research].flatMap((s) => (s.kind === "ready" ? s.data.companies.map((c) => c.symbol) : [])));
  const dataReady = portfolio.kind !== "loading" && research.kind !== "loading";
  const held = Object.entries(holdings);

  function pick(company: Listed) {
    setQuery("");
    if (canAddInvested(company[0])) setEditing(company); // over the plan's limit: the plans sheet opens instead
  }

  return (
    <div>
      <label htmlFor="stock-search" className="sr-only">
        Search any NSE company
      </label>
      <input
        id="stock-search"
        type="text"
        inputMode="search"
        autoComplete="off"
        spellCheck={false}
        value={query}
        onChange={(event) => setQuery(event.target.value)}
        placeholder="Search any NSE company"
        className="min-h-12 w-full min-w-0 rounded-full border border-line bg-surface px-4 text-base shadow-card"
      />
      {list.kind === "error" && <p className="mt-2 text-xs text-watch">The company list could not be loaded. Check your connection and reload.</p>}
      {query.trim() !== "" && list.kind === "ready" && (
        <ul className="card mt-2 divide-y divide-divider overflow-hidden" data-testid="stock-results">
          {results.map((company) => (
            <li key={company[0]}>
              <button type="button" onClick={() => pick(company)} className="flex min-h-14 w-full items-center gap-3 px-3 py-2 text-left">
                <Avatar symbol={company[0]} name={company[1]} size={32} />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{company[1]}</span>
                  <span className="block text-xs text-ink-faint">{company[0]}</span>
                </span>
                <span className="shrink-0 text-xs font-semibold text-accent">{holdings[company[0]] ? "Edit" : "Add"}</span>
              </button>
            </li>
          ))}
          {results.length === 0 && (
            <li className="px-4 py-3 text-sm text-ink-soft" role="status">
              No NSE company matches that.
            </li>
          )}
        </ul>
      )}

      {held.length === 0 ? (
        <p className="card mt-4 p-4 text-sm leading-6 text-ink-soft">Nothing added yet. Search above to add a company you hold. Until then the Brief shows a demo portfolio.</p>
      ) : (
        <ul className="mt-4 space-y-2" aria-label="Your investments">
          {held.map(([symbol, holding]) => {
            const company: Listed = [symbol, nameOf.get(symbol) ?? symbol];
            return <Row key={symbol} company={company} holding={holding} hasData={!dataReady || withData.has(symbol)} onEdit={() => setEditing(company)} />;
          })}
        </ul>
      )}
      <p className="mt-4 text-xs leading-5 text-ink-faint">Company names and symbols from NSE’s equity list. Your entries stay on this phone. For understanding only, not advice.</p>

      <BottomSheet open={editing !== null} onClose={() => setEditing(null)} title={editing && holdings[editing[0]] ? "Edit investment" : "Add to my investments"}>
        {editing && <HoldingForm key={editing[0]} company={editing} saved={holdings[editing[0]]} onDone={() => setEditing(null)} />}
      </BottomSheet>
    </div>
  );
}
