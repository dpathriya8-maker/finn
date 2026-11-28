"use client";

import { useEffect, useState } from "react";
import { loadAskSnapshot, presetQuestions, useDemoMode, type AskSnapshot } from "@/lib/demo";
import { canAsk, countQuestion, LIMITS, usePlan } from "@/lib/plan";
import { askDocuments } from "@/lib/researchApi";
import { dateLabel } from "@/lib/research";
import { pageLink, type AskResult } from "@/lib/research";
import { BRAND_NAME } from "@/lib/brand";

const MAX = 300;

type View =
  | { kind: "idle" }
  | { kind: "asking" }
  | { kind: "result"; result: AskResult; fromSnapshot: boolean }
  | { kind: "needs-live" }
  | { kind: "refused"; message: string }
  | { kind: "asleep" };

function Source({ result, doc, page }: { result: AskResult; doc: string; page: number }) {
  const found = result.documents.find((d) => d.id === doc);
  const link = found ? pageLink(found, page) : null;
  const label = found ? `${found.period ?? found.title}, page ${page}` : `page ${page}`;
  return (
    <span className="flex flex-wrap items-center gap-x-2 text-xs text-ink-faint">
      <span>{found?.title ? `${found.title}, page ${page}` : label}</span>
      {link && (
        <a href={link} target="_blank" rel="noopener noreferrer" className="inline-flex min-h-11 items-center font-medium text-accent underline underline-offset-2">
          Open at page {page}
        </a>
      )}
    </span>
  );
}

function Result({ result }: { result: AskResult }) {
  if (result.status === "not_found") {
    return (
      <div role="status" className="card p-4">
        <p className="text-base font-semibold">Not found in the documents</p>
        <p className="mt-1 text-sm leading-6 text-ink-soft">The filings {BRAND_NAME} has read do not say. It does not guess, and it does not use anything outside them.</p>
      </div>
    );
  }
  return (
    <div role="status" className="space-y-3">
      {result.status === "answered" && result.answer && <p className="text-base font-semibold leading-snug">{result.answer}</p>}
      <p className="text-xs leading-5 text-ink-faint">{result.note}</p>
      {(result.status === "answered" ? result.citations.map((c) => ({ doc: c.doc, page: c.page, text: c.quote })) : result.passages).map((item) => (
        <figure key={`${item.doc}-${item.page}-${item.text.slice(0, 20)}`}>
          <blockquote className="border-l-2 border-line pl-3 text-sm leading-6">“{item.text}”</blockquote>
          <figcaption className="mt-1.5 pl-3">
            <Source result={result} doc={item.doc} page={item.page} />
          </figcaption>
        </figure>
      ))}
    </div>
  );
}

/** Ask the documents: one question, answered only from the filings, with quotes, or "Not found in the documents". */
export function AskBox({ symbol, suggestions }: { symbol: string; suggestions: string[] }) {
  const [question, setQuestion] = useState("");
  const [view, setView] = useState<View>({ kind: "idle" });
  const demo = useDemoMode();
  const plan = usePlan();
  const daily = LIMITS[plan.tier].questions;
  const [snap, setSnap] = useState<AskSnapshot | null>(null);
  const [toast, setToast] = useState(false);

  useEffect(() => {
    let cancelled = false;
    void loadAskSnapshot().then((loaded) => !cancelled && setSnap(loaded));
    return () => {
      cancelled = true;
    };
  }, []);
  useEffect(() => {
    if (!toast) return;
    const timer = setTimeout(() => setToast(false), 5000);
    return () => clearTimeout(timer);
  }, [toast]);

  const captured = presetQuestions(snap, symbol);
  const chips = captured.length > 0 ? captured : suggestions;

  async function submit(text: string) {
    const q = text.trim();
    if (q.length < 4) return setView({ kind: "refused", message: "Ask a full question, for example “What did management say about capex?”" });
    if (!canAsk()) return; // today's questions are used up: the plans sheet opens instead
    setView({ kind: "asking" });
    const outcome = await askDocuments(symbol, q, demo);
    if (outcome.kind === "result") {
      countQuestion();
      setView({ kind: "result", result: outcome.result, fromSnapshot: Boolean(outcome.fromSnapshot) });
      if (outcome.fromSnapshot && !demo) setToast(true); // live mode could not reach the engine and fell back to the capture
    } else if (outcome.kind === "needs-live") setView({ kind: "needs-live" });
    else if (outcome.kind === "refused") setView({ kind: "refused", message: outcome.message });
    else setView({ kind: "asleep" });
  }

  return (
    <section aria-labelledby="ask-title" className="card p-4">
      <h2 id="ask-title" className="text-sm font-semibold">
        Ask the documents
      </h2>
      <p className="mt-1 text-xs leading-5 text-ink-faint">Answered only from this company’s filings. If they do not say, you get “Not found in the documents”.</p>
      <form
        className="mt-3"
        onSubmit={(event) => {
          event.preventDefault();
          void submit(question);
        }}
      >
        <label htmlFor="ask" className="sr-only">
          Your question about {symbol}
        </label>
        <textarea
          id="ask"
          value={question}
          onChange={(event) => setQuestion(event.target.value)}
          maxLength={MAX}
          rows={2}
          placeholder="Ask anything the filings might say, e.g. margins"
          className="w-full resize-none rounded-button border border-line bg-surface px-3 py-2.5 text-base leading-6 placeholder:text-ink-faint"
        />
        <div className="mt-1 flex items-center justify-between text-xs text-ink-faint">
          <span>
            {question.length}/{MAX}
          </span>
          {Number.isFinite(daily) && <span>{Math.max(0, daily - plan.asked)} of {daily} questions left today</span>}
        </div>
        <button type="submit" disabled={view.kind === "asking"} className="btn-primary mt-2 min-h-12 w-full">
          {view.kind === "asking" ? "Searching the filings…" : "Ask"}
        </button>
      </form>

      <ul className="mt-3 flex flex-wrap gap-2">
        {chips.map((s) => (
          <li key={s}>
            <button
              type="button"
              onClick={() => {
                setQuestion(s);
                void submit(s);
              }}
              className="min-h-11 rounded-full border border-line px-3 text-left text-xs font-medium text-ink-soft"
            >
              {s}
            </button>
          </li>
        ))}
      </ul>

      <div className="mt-4" aria-live="polite">
        {view.kind === "result" && <Result result={view.result} />}
        {view.kind === "result" && view.fromSnapshot && snap && (
          <p className="mt-3 text-xs leading-5 text-ink-faint">Captured answer from {dateLabel(snap.capturedAt)}, read from the same filings.</p>
        )}
        {view.kind === "needs-live" && (
          <p role="status" className="text-sm leading-6 text-ink-soft">
            Custom questions need live mode — try one of these.
          </p>
        )}
        {view.kind === "refused" && (
          <p role="alert" className="text-sm leading-6 text-watch">
            {view.message}
          </p>
        )}
        {view.kind === "asleep" && (
          <p role="status" className="text-sm leading-6 text-watch">
            The research engine is asleep or not reachable. It wakes in about a minute. Try the question again shortly.
          </p>
        )}
      </div>
      {toast && (
        <div className="pointer-events-none fixed inset-x-0 bottom-24 z-20 mx-auto max-w-[430px] px-4">
          <p role="status" className="rounded-button bg-ink px-4 py-3 text-sm text-page shadow-card">
            Live data unavailable — showing demo snapshot
          </p>
        </div>
      )}
    </section>
  );
}
