"""Capture the demo snapshot: REAL answers from the live engine, saved into the frontend so demo mode never waits on it.

    python scripts/capture_demo_snapshot.py                      # the deployed engine from FINN_API_URL or the default below
    python scripts/capture_demo_snapshot.py --api http://localhost:8000
    python scripts/capture_demo_snapshot.py --symbols NAUKRI BAJFINANCE --wait 240

What is captured, and what is not
- Ask the documents: the preset questions, for each researched company, asked through the engine's own /ask route.
  Saved to frontend/public/demo/ask.json with a capturedAt timestamp. Nothing is edited or invented: a question the engine
  could not answer is left out and listed at the end, never filled in.
- The Brief, Alerts and the researched companies are already static files written by the pipeline (frontend/public/data/).
  Refresh them with `python -m pipeline.run` and `python -m pipeline.research` from backend/; this script does not touch them.

The engine on Render's free tier sleeps, so the script wakes it first: it polls /health, retrying for up to --wait seconds.
Standard library only; no key is read or sent (the engine holds its own).
"""
from __future__ import annotations

import argparse
import json
import os
import sys
import time
import urllib.error
import urllib.request
from datetime import datetime, timezone
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "frontend" / "public" / "demo" / "ask.json"
RESEARCH_INDEX = ROOT / "frontend" / "public" / "data" / "research" / "index.json"
DEFAULT_API = "https://finn-api-v8fm.onrender.com"
# The same three questions the Research screen offers as chips (frontend/components/research/RecordView.tsx).
PRESETS = ["What did they say about margins?", "What risks did they mention?", "What is their capex plan?"]


def call(url: str, body: dict | None = None, timeout: float = 60) -> tuple[int, dict]:
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, headers={"Content-Type": "application/json", "User-Agent": "finn-demo-capture"})
    try:
        with urllib.request.urlopen(req, timeout=timeout) as res:
            return res.status, json.loads(res.read())
    except urllib.error.HTTPError as err:
        try:
            return err.code, json.loads(err.read())
        except ValueError:
            return err.code, {}


def wake(api: str, wait_s: float) -> bool:
    started = time.time()
    while time.time() - started < wait_s:
        try:
            status, body = call(f"{api}/health", timeout=20)
            if status == 200 and body.get("status") == "ok":
                print(f"engine online after {time.time() - started:.0f}s")
                return True
        except (urllib.error.URLError, TimeoutError, OSError) as err:
            print(f"  waking… ({type(err).__name__}, {time.time() - started:.0f}s)")
        time.sleep(5)
    return False


def shape_ok(result: dict, question: str) -> bool:
    return (
        result.get("status") in ("answered", "passages", "not_found")
        and isinstance(result.get("documents"), list)
        and result.get("question", question) is not None
    )


def main() -> int:
    ap = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    ap.add_argument("--api", default=os.getenv("FINN_API_URL", DEFAULT_API))
    ap.add_argument("--symbols", nargs="*", help="default: every researched company that has documents")
    ap.add_argument("--wait", type=float, default=180, help="seconds to wait for the engine to wake")
    args = ap.parse_args()
    api = args.api.rstrip("/")

    symbols = args.symbols
    if not symbols:
        index = json.loads(RESEARCH_INDEX.read_text(encoding="utf-8"))
        symbols = [c["symbol"] for c in index["companies"] if c.get("documents", 0) > 0]
    if not wake(api, args.wait):
        print(f"FAILED: the engine at {api} did not answer /health within {args.wait:.0f}s. Nothing was written.")
        return 1

    answers: dict[str, dict] = {}
    missed: list[str] = []
    for symbol in symbols:
        for question in PRESETS:
            for attempt in (1, 2, 3):
                try:
                    status, result = call(f"{api}/ask", {"ticker": symbol, "question": question}, timeout=90)
                except (urllib.error.URLError, TimeoutError, OSError) as err:
                    status, result = 0, {}
                    print(f"  {symbol}: {type(err).__name__}")
                if status == 200 and shape_ok(result, question):
                    answers.setdefault(symbol, {})[question] = result
                    print(f"  {symbol}: {question!r} -> {result['status']}")
                    break
                if status == 429:
                    time.sleep(20 * attempt)  # rate limit: wait, do not hammer
                else:
                    time.sleep(3)
            else:
                missed.append(f"{symbol}: {question}")
            time.sleep(1.5)

    if not answers:
        print("FAILED: no answer could be captured. Nothing was written.")
        return 1
    OUT.parent.mkdir(parents=True, exist_ok=True)
    snapshot = {"schema": 1, "capturedAt": datetime.now(timezone.utc).isoformat(timespec="seconds"), "answers": answers}
    OUT.write_text(json.dumps(snapshot, ensure_ascii=False, indent=1) + "\n", encoding="utf-8")
    total = sum(len(v) for v in answers.values())
    print(f"wrote {OUT.relative_to(ROOT)}: {total} answers for {len(answers)} companies")
    if missed:
        print("NOT captured (left out, not faked):\n  " + "\n  ".join(missed))
    return 0


if __name__ == "__main__":
    sys.exit(main())
