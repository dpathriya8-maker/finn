"""Checks demo mode in a phone-sized Chromium (390x844) with the engine completely unreachable.

    # build and serve with an address that cannot resolve, so any call to the engine fails:
    #   cd frontend && NEXT_PUBLIC_API_URL=http://backend.invalid npm run build
    #   NEXT_PUBLIC_API_URL=http://backend.invalid npx next start -p 3100
    backend/.venv/Scripts/python scripts/demo_mode_check.py http://localhost:3100 [shots-dir]

Exit code 1 if any check fails. Failed requests to the unreachable engine are expected and ignored; any other error fails the run.
"""
from __future__ import annotations

import os
import sys
import time
from pathlib import Path

sys.path.insert(0, str(Path(__file__).parent))
from check_live import SET_VALUE_JS, Browser, shot  # noqa: E402

MISSING_ENGINE = "backend.invalid"


def wait_for(tab, expression: str, seconds: float, every: float = 0.1):
    end = time.time() + seconds
    value = None
    while time.time() < end:
        try:
            value = tab.js(expression)
        except Exception:
            value = None
        if value:
            return value
        time.sleep(every)
    return value


def main() -> int:
    sys.stdout.reconfigure(encoding="utf-8")
    base = (sys.argv[1] if len(sys.argv) > 1 else "http://localhost:3100").rstrip("/")
    shots = Path(sys.argv[2]) if len(sys.argv) > 2 else None
    results: list[tuple[str, bool, str]] = []

    def record(name: str, ok: bool, detail: str = "") -> None:
        results.append((name, bool(ok), detail))
        print(("  ok   " if ok else "  FAIL ") + name + (f"  [{detail}]" if detail and not ok else ""))

    browser = Browser(port=int(os.environ.get("FINN_CHECK_PORT", "9477")))
    try:
        tab = browser.tab()
        tab.call("Emulation.setDeviceMetricsOverride", width=390, height=844, deviceScaleFactor=2, mobile=True)
        tab.call("Network.enable")
        tab.call("Network.setCacheDisabled", cacheDisabled=True)

        def go(path: str) -> float:
            started = time.time()
            tab.call("Page.navigate", url=base + path)
            return started

        print("Cold load, Brief")
        tab.call("Page.navigate", url="about:blank")
        tab.js("try { sessionStorage.clear(); localStorage.clear(); } catch (e) {} true")
        started = go("/")
        found = wait_for(tab, "document.querySelectorAll('article').length > 0", 15)
        took = time.time() - started
        record(f"the first cards are on screen in under 2 s ({took:.2f} s)", found and took < 2.0, f"{took:.2f}s")
        time.sleep(1)
        pill = tab.js("(() => { const p = document.querySelector('header [role=status]'); if (!p) return null; const r = p.getBoundingClientRect(); return {text: p.textContent.trim(), h: r.height, right: r.right, bottom: r.bottom}; })()")
        record("the header pill says Demo snapshot with the data's own date", pill and pill["text"].startswith("Demo snapshot · as of "), str(pill))
        record("the pill fits in the header (390 px wide, under 60 px from the top)", pill and pill["right"] <= 390 and pill["bottom"] < 60, str(pill))
        record("no 'Waking up' or 'Engine offline' anywhere", not tab.js("/Waking up|Engine offline|Engine not configured|Checking engine/.test(document.body.textContent)"))
        record("no sideways scroll", tab.js("document.documentElement.scrollWidth <= 390"))
        if shots:
            shot(tab, shots / "demo-mode-brief.png", 390)

        print("Brief to the end")
        end = tab.js("(() => { const e = document.querySelector('[data-testid=caught-up]'); return e ? e.textContent.trim() : null; })()")
        record("the Brief ends with the caught-up line", end and ("all caught up" in end or "everything in the latest data" in end), str(end))
        # the default window is 3 days, and results season is over; the user can widen it, so do that to reach a results card
        tab.js("localStorage.setItem('finn.settings.v1', JSON.stringify({windowHours: 336})); true")
        go("/")
        wait_for(tab, "document.querySelectorAll('article').length > 0", 8)
        tab.js("""(() => { const a = [...document.querySelectorAll('article')].find(x => x.textContent.includes('Kaynes') && /result/i.test(x.textContent));
          if (a) a.querySelector('button[aria-expanded]')?.click(); })()""")
        record("a results card (14-day window) shows Revenue, EBITDA, PBT, PAT with QoQ and YoY", wait_for(tab, "['Revenue','EBITDA','PBT','PAT','QoQ','YoY'].every(w => document.body.textContent.includes(w))", 4))
        tab.js("localStorage.clear(); true")

        print("Alerts")
        go("/alerts")
        record("Alerts opens with content", wait_for(tab, "document.querySelector('main')?.textContent.length > 200", 5))

        print("Research, a prepared company")
        started = go("/research?symbol=NAUKRI")
        record("Naukri's Promise Tracker shows at once", wait_for(tab, "/Delivered \\d+ of \\d+ promises|Kept|Partly/.test(document.body.textContent) && !!document.querySelector('textarea')", 6))
        record("no spinner or waking panel", not tab.js("/Waking up the research engine|Reading NAUKRI/.test(document.body.textContent)"))
        chips = tab.js("[...document.querySelectorAll('ul li button')].map(b => b.textContent.trim()).filter(t => t.endsWith('?'))")
        record("three preset question chips", chips and len(chips) == 3, str(chips))
        tab.js("(() => { window.__t0 = performance.now(); const b = [...document.querySelectorAll('ul li button')].find(x => x.textContent.includes('margins')); b.click(); })()")
        ok = wait_for(tab, "document.querySelectorAll('blockquote').length > 0", 3)
        spent = tab.js("performance.now() - window.__t0")
        record(f"a chip answers from the snapshot with quotes in under 1 s ({spent:.0f} ms)", ok and spent < 1000, f"{spent:.0f} ms")
        record("the answer is labelled as captured", tab.js("/Captured answer from/.test(document.body.textContent)"))
        if shots:
            shot(tab, shots / "demo-mode-ask.png", 390, max_height=3200)

        print("A custom question, engine unreachable")
        tab.js("""(() => { const t = document.querySelector('textarea');
          Object.getOwnPropertyDescriptor(HTMLTextAreaElement.prototype, 'value').set.call(t, 'Who is the auditor of the company?');
          t.dispatchEvent(new Event('input', { bubbles: true }));
          window.__t1 = performance.now();
          [...document.querySelectorAll('button')].find(x => x.textContent.trim() === 'Ask').click(); })()""")
        msg = wait_for(tab, "/Custom questions need live mode/.test(document.body.textContent)", 9)
        spent = tab.js("performance.now() - window.__t1")
        record(f"it says 'Custom questions need live mode' within 6.5 s ({spent / 1000:.1f} s)", msg and spent < 6500, f"{spent:.0f} ms")

        print("An unprepared company")
        go("/research?symbol=TITAN")
        record("TITAN says it was not researched, with no waiting panel and a Try live mode link", wait_for(tab, "/has not been researched yet/.test(document.body.textContent) && [...document.querySelectorAll('a')].some(a => a.textContent.includes('Try live mode'))", 5) and not tab.js("/Waking up the research engine/.test(document.body.textContent)"))

        print("Live mode on request")
        go("/?live=1")
        record("?live=1 switches the header pill to the engine's real status", wait_for(tab, "/Checking engine|Waking up|Engine offline/.test(document.querySelector('header').textContent)", 6))
        go("/research?symbol=NAUKRI")
        wait_for(tab, "[...document.querySelectorAll('ul li button')].some(x => x.textContent.includes('margins'))", 8)
        tab.js("(() => { const b = [...document.querySelectorAll('ul li button')].find(x => x.textContent.includes('margins')); if (b) b.click(); })()")
        record("live mode, engine unreachable: the captured answer appears with the toast", wait_for(tab, "document.body.textContent.includes('Live data unavailable — showing demo snapshot') && document.querySelectorAll('blockquote').length > 0", 9))
        go("/?demo=1")
        record("?demo=1 returns to demo", wait_for(tab, "document.querySelector('header').textContent.includes('Demo snapshot')", 5))

        other = [e for e in tab.errors if MISSING_ENGINE not in e and "ERR_NAME_NOT_RESOLVED" not in e and "Failed to load resource" not in e]
        record("no console errors other than the unreachable engine", not other, "; ".join(other[:3]))
    finally:
        browser.close()
    failed = [r for r in results if not r[1]]
    print(f"\n{len(results) - len(failed)} of {len(results)} demo-mode checks passed")
    return 1 if failed else 0


if __name__ == "__main__":
    sys.exit(main())
