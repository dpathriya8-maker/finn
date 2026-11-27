"""Capture REAL news headlines for what the demo follows, into frontend/public/demo/news.json.

Source: Google News RSS search (free, no key). Nothing is written by hand: every row is a headline, source, time and link taken
from the feed. If the network fails, an empty file is written and the app shows "Live news appears in live mode."

Run:  python scripts/capture_news.py
"""
from __future__ import annotations

import json
import sys
import urllib.parse
import urllib.request
import xml.etree.ElementTree as ET
from datetime import datetime, timezone
from email.utils import parsedate_to_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "frontend" / "public" / "demo" / "news.json"
PER_QUERY = 4
MAX_ITEMS = 60

# id -> search query. Topic ids match frontend/lib/news.ts.
TOPICS = {
    "rbi": "RBI monetary policy",
    "defence": "India defence stocks",
    "ev": "India electric vehicles",
    "banking": "India banking sector",
    "semis": "India electronics manufacturing",
}


def fetch(query: str) -> list[dict]:
    url = "https://news.google.com/rss/search?" + urllib.parse.urlencode({"q": query + " when:14d", "hl": "en-IN", "gl": "IN", "ceid": "IN:en"})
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
            when = parsedate_to_datetime(pub).astimezone(timezone.utc).isoformat()
        except (TypeError, ValueError):
            continue
        rows.append({"headline": title, "source": source, "time": when, "link": link})
    return rows[:PER_QUERY]


def targets() -> list[tuple[str, str, str]]:
    """(kind, id, query): the demo portfolio's companies, the topics, and people named in the Brief's data."""
    out: list[tuple[str, str, str]] = []
    for c in json.loads((ROOT / "config" / "portfolio.json").read_text(encoding="utf8"))["companies"]:
        name = c["name"].replace(" Ltd", "").replace(" (India)", "")
        out.append(("company", c["symbol"], f'"{name}"'))
    out += [("topic", k, v) for k, v in TOPICS.items()]
    brief = json.loads((ROOT / "frontend" / "public" / "data" / "brief.json").read_text(encoding="utf8"))
    names: list[tuple[str, str]] = []
    for it in brief["items"]:
        card = it.get("card") or {}
        for p in card.get("people", []) if card.get("type") == "management" else []:
            name = (p.get("name") or "").strip()
            for pre in ("Mr. ", "Ms. ", "Mrs. ", "Dr. ", "Shri "):
                name = name.removeprefix(pre)
            if len(name.split()) >= 2 and name not in [n for n, _ in names]:
                names.append((name, it["symbol"]))
    out += [("person", n, f'"{n}"') for n, _ in names[:8]]
    return out


def main() -> int:
    seen: dict[str, dict] = {}
    for kind, ident, query in targets():
        try:
            rows = fetch(query)
        except Exception as exc:  # noqa: BLE001 - any network or parse failure degrades to fewer rows
            print(f"skip {kind}:{ident}: {type(exc).__name__}", file=sys.stderr)
            continue
        for row in rows:
            entry = seen.setdefault(row["link"], {**row, "tags": []})
            tag = {"kind": kind, "id": ident}
            if tag not in entry["tags"]:
                entry["tags"].append(tag)
    items = sorted(seen.values(), key=lambda r: r["time"], reverse=True)[:MAX_ITEMS]
    OUT.parent.mkdir(parents=True, exist_ok=True)
    OUT.write_text(
        json.dumps({"schema": 1, "captured_at": datetime.now(timezone.utc).isoformat(), "source": "Google News RSS", "items": items}, ensure_ascii=False, indent=1),
        encoding="utf8",
    )
    print(f"wrote {len(items)} items to {OUT}")
    return 0


if __name__ == "__main__":
    raise SystemExit(main())
