"""Capture REAL news headlines for what the demo follows, into frontend/public/demo/news.json.

Source: Google News RSS search (free, no key). Nothing is written by hand: every row is a headline, source, time and link taken
from the feed. A headline is kept only if its TITLE contains the followed name as a whole word or phrase (case-insensitive; for a
company also its NSE symbol and a common short name). Items older than 7 days are dropped, near-identical titles are merged, and
the result is newest first. A follow with fewer than MIN_PER_TARGET matching headlines gets none: nothing is padded.
If the network fails, an empty file is written and the app shows "Live news appears in live mode."

Run:  python scripts/capture_news.py
"""
from __future__ import annotations

import json
import re
import sys
import time
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from dataclasses import dataclass
from datetime import datetime, timedelta, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "frontend" / "public" / "demo" / "news.json"
MAX_AGE = timedelta(days=7)
PER_TARGET = 4
MIN_PER_TARGET = 2
MAX_ITEMS = 120

# Topic id (matches frontend/lib/news.ts) -> label and the words that must appear in a title.
TOPICS = {
    "rbi": ("RBI policy", ["RBI", "Reserve Bank of India", "Reserve Bank"]),
    "defence": ("Defence", ["defence", "defense"]),
    "ev": ("EV", ["EV", "EVs", "electric vehicle", "electric vehicles"]),
    "banking": ("Banking", ["banking", "bank", "banks"]),
    "semis": ("Electronics", ["electronics", "semiconductor", "semiconductors"]),
}

# Common short names for the demo companies, besides the registered name and the NSE symbol.
SHORT = {
    "HDFCBANK": ["HDFC Bank"], "LT": ["L&T", "Larsen & Toubro"], "SUNPHARMA": ["Sun Pharma"], "MARUTI": ["Maruti Suzuki", "Maruti"],
    "BHARTIARTL": ["Airtel", "Bharti Airtel"], "TATASTEEL": ["Tata Steel"], "CHOLAFIN": ["Chola", "Cholamandalam"],
    "APOLLOHOSP": ["Apollo Hospitals"], "DIXON": ["Dixon Technologies", "Dixon"], "KAYNES": ["Kaynes Technology", "Kaynes"],
    "DEEPAKNTR": ["Deepak Nitrite"], "PERSISTENT": ["Persistent Systems"], "INFY": ["Infosys"], "RELIANCE": ["Reliance Industries", "Reliance"],
    "POLYCAB": ["Polycab"], "TRENT": ["Trent"], "CDSL": ["CDSL"], "ITC": ["ITC"],
}


@dataclass
class Target:
    kind: str
    ident: str
    label: str
    terms: list[str]


def term_regex(term: str) -> re.Pattern[str]:
    """The term as a whole word or phrase: not glued to letters, digits, underscores or '&' on either side."""
    return re.compile(r"(?<![\w&])" + re.escape(term).replace(r"\ ", r"\s+") + r"(?![\w&])", re.IGNORECASE)


def title_matches(title: str, terms: list[str]) -> bool:
    return any(term_regex(t).search(title) for t in terms)


def fetch(terms: list[str]) -> list[dict]:
    query = " OR ".join(f'"{t}"' for t in terms if len(t) >= 2) + " when:7d"
    url = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": query, "hl": "en-IN", "gl": "IN", "ceid": "IN:en"})
    req = urllib.request.Request(url, headers={"User-Agent": "Mozilla/5.0 (FINN news capture)"})
    with urllib.request.urlopen(req, timeout=15) as res:
        root = ET.fromstring(res.read())
    rows = []
    for item in root.iter("item"):
        title = (item.findtext("title") or "").strip()
        link = (item.findtext("link") or "").strip()
        pub = item.findtext("pubDate")
        src = item.find("source")
        source = (src.text or "").strip() if src is not None and src.text else ""
        if source and title.endswith(" - " + source):
            title = title[: -len(source) - 3].strip()
        if not (title and link and pub and source and link.startswith("https://")):
            continue
        try:
            when = parsedate_to_datetime(pub).astimezone(timezone.utc)
        except (TypeError, ValueError):
            continue
        rows.append({"headline": title, "source": source, "when": when, "link": link})
    return rows


def tokens(title: str) -> frozenset[str]:
    return frozenset(re.findall(r"[a-z0-9]+", title.lower()))


def near_duplicate(a: frozenset[str], b: frozenset[str]) -> bool:
    if not a or not b:
        return False
    return len(a & b) / len(a | b) >= 0.7


def targets() -> list[Target]:
    """The demo portfolio's companies, the topics, and people named in the Brief's management-change cards."""
    out: list[Target] = []
    for c in json.loads((ROOT / "config" / "portfolio.json").read_text(encoding="utf8"))["companies"]:
        full = re.sub(r"\s*\(India\)|\s+Ltd$", "", c["name"]).strip()
        terms = [full, *SHORT.get(c["symbol"], [])]
        if len(c["symbol"]) >= 3:
            terms.append(c["symbol"])
        out.append(Target("company", c["symbol"], SHORT.get(c["symbol"], [full])[0], list(dict.fromkeys(terms))))
    out += [Target("topic", k, label, words) for k, (label, words) in TOPICS.items()]
    brief = json.loads((ROOT / "frontend" / "public" / "data" / "brief.json").read_text(encoding="utf8"))
    names: list[str] = []
    for it in brief["items"]:
        card = it.get("card") or {}
        for p in card.get("people", []) if card.get("type") == "management" else []:
            name = (p.get("name") or "").strip()
            for pre in ("Mr. ", "Ms. ", "Mrs. ", "Dr. ", "Shri "):
                name = name.removeprefix(pre)
            if len(name.split()) >= 2 and name not in names:
                names.append(name)
    out += [Target("person", n, n, [n]) for n in names[:8]]
    return out


def main() -> int:
    now = datetime.now(timezone.utc)
    by_link: dict[str, dict] = {}
    for t in targets():
        rows = None
        for attempt in range(3):
            try:
                rows = fetch(t.terms)
                break
            except Exception as exc:  # noqa: BLE001 - any network or parse failure degrades to fewer rows
                print(f"retry {t.kind}:{t.ident}: {type(exc).__name__}", file=sys.stderr)
                time.sleep(3 * (attempt + 1))
        if rows is None:
            continue
        kept: list[dict] = []
        for row in sorted(rows, key=lambda r: r["when"], reverse=True):
            if now - row["when"] > MAX_AGE or row["when"] > now + timedelta(hours=1):
                continue
            if not title_matches(row["headline"], t.terms):
                continue
            toks = tokens(row["headline"])
            if any(near_duplicate(toks, tokens(k["headline"])) for k in kept):
                continue
            kept.append(row)
            if len(kept) == PER_TARGET:
                break
        if len(kept) < MIN_PER_TARGET:
            print(f"none for {t.kind}:{t.ident} ({len(kept)} matching)", file=sys.stderr)
            continue
        for row in kept:
            entry = by_link.setdefault(row["link"], {**row, "when": row["when"], "tags": []})
            tag = {"kind": t.kind, "id": t.ident, "label": t.label}
            if tag not in entry["tags"]:
                entry["tags"].append(tag)

    # One headline can be found for two follows under different links; merge near-identical titles across everything.
    items: list[dict] = []
    for row in sorted(by_link.values(), key=lambda r: r["when"], reverse=True):
        twin = next((i for i in items if near_duplicate(tokens(i["headline"]), tokens(row["headline"]))), None)
        if twin is None:
            items.append(row)
        else:
            for tag in row["tags"]:
                if tag not in twin["tags"]:
                    twin["tags"].append(tag)
    items = items[:MAX_ITEMS]
    for i in items:
        i["time"] = i.pop("when").isoformat()
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        json.dumps({"schema": 2, "captured_at": now.isoformat(), "source": "Google News RSS", "items": items}, ensure_ascii=False, indent=1),
        encoding="utf8",
    )
    print(f"wrote {len(items)} items to {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
