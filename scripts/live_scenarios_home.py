"""The redesigned home and the other screens it leads to. Registered from live_scenarios.define."""

SEVEN = "localStorage.setItem('finn.settings.v1', JSON.stringify({windowHours:168})); true"
FOLLOW = "localStorage.setItem('finn.follow.v1', JSON.stringify({companies:['KAYNES','HDFCBANK'],people:[],topics:[]})); true"
SHELVES = "[...document.querySelectorAll('#panel-invested [data-testid=carousel]')]"
BAR = "document.querySelector('[data-testid=review-bar]')"
LATER = "new Promise(r => setTimeout(() => r({}), {}))"


def later(expression: str, ms: int = 600) -> str:
    return f"new Promise(r => setTimeout(() => r({expression}), {ms}))"


def define(scenario) -> None:
    scenario(
        "home",
        "/",
        setup=[SEVEN, FOLLOW],
        wait=5,
        shot_name="home",
        checks=[
            ("the greeting and summary are one heading@all", "/Good (morning|afternoon|evening).*·.*things? changed/.test(document.querySelector('h1').textContent)"),
            ("the search box goes to Research", "document.querySelector('a[aria-label=\"Search a company or ask the documents\"]').getAttribute('href') === '/research'"),
            ("six shortcuts, the sixth peeking@all", "(() => { const li = [...document.querySelectorAll('[data-testid=shortcuts] li')]; const r = li[5].getBoundingClientRect(); return li.length === 6 && r.left < innerWidth && r.right > innerWidth; })()"),
            ("every shelf shows the next tile at its edge@all", f"{SHELVES}.length >= 3 && {SHELVES}.every(u => {{ const next = u.children[1].getBoundingClientRect(), box = u.getBoundingClientRect(); return next.left < box.right - 16 && next.right > box.right; }})"),
            ("no shelf holds more than six cards and a See all", f"{SHELVES}.every(u => u.children.length <= 7 && u.lastElementChild.textContent.includes('See all'))"),
            ("a shelf swipes sideways without moving the page or the tabs", later(f"(() => {{ const u = {SHELVES}[0]; u.scrollBy({{left: u.clientWidth, behavior: 'instant'}}); return u.scrollLeft > 0 && scrollX === 0 && document.getElementById('tab-invested').getAttribute('aria-selected') === 'true'; }})()")),
            ("the bar sits just above the nav", f"(() => {{ const b = {BAR}.getBoundingClientRect(), n = document.querySelector('nav[aria-label=Main]').getBoundingClientRect(); return b.bottom <= n.top + 1 && b.bottom >= n.top - 12; }})()"),
            ("at the end of the page the bar covers nothing", later(f"(() => {{ scrollTo(0, document.body.scrollHeight); const end = document.querySelector('#panel-invested [data-testid=caught-up]').getBoundingClientRect(), b = {BAR}.getBoundingClientRect(); return end.bottom <= b.top + 1; }})()")),
        ],
    )
    scenario(
        "home-card-sheet",
        "/",
        setup=[SEVEN],
        steps=["document.querySelector('#panel-invested article button').click()"],
        wait=5,
        shot_name="home-sheet",
        checks=[
            ("tapping a card opens its filings in a bottom sheet, the first one open", "!!document.querySelector('[role=dialog] article button[aria-expanded=true]')"),
            ("the sheet fits the screen and scrolls inside@all", "(() => { const d = document.querySelector('[role=dialog]'); return d.getBoundingClientRect().top >= 0 && getComputedStyle(d).overflowY === 'auto'; })()"),
        ],
    )
    scenario(
        "home-all-reviewed",
        "/",
        setup=[SEVEN, "(async () => { const b = await (await fetch('/data/brief.json')).json(); localStorage.setItem('finn.reviewed.v1', JSON.stringify(b.items.map(i => i.id))); return true; })()"],
        wait=2,
        contrast=False,
        checks=[
            ("with everything reviewed the bar says all caught up", f"{BAR}.textContent.includes('All caught up')"),
            ("and then goes away", later(f"!{BAR}", 4500)),
        ],
    )
    scenario("filings", "/filings", setup=[SEVEN], wait=5, shot_name="filings", checks=[("the full list is grouped", "document.querySelector('main').textContent.includes('Worth a look')")])
    scenario("filings-results", "/filings?show=results", setup=[SEVEN], wait=5, checks=[("only results companies", "document.querySelector('h1').textContent === 'Results' && document.querySelectorAll('article').length >= 1")])
    scenario("filings-management", "/filings?show=management", setup=[SEVEN], wait=5, checks=[("only management changes", "document.querySelector('h1').textContent === 'Management changes' && document.querySelectorAll('article').length >= 1")])
    scenario("filings-news", "/filings?show=news", setup=[FOLLOW], wait=5, checks=[("the headlines are listed", "document.querySelectorAll('[data-testid=news-section] li').length > 0")])
    scenario("experts", "/experts", shot_name="experts")
    scenario("experts-booking", "/experts", steps=["window.__byText('button', 'Book').click()"])
    scenario("following", "/settings/following", setup=[FOLLOW], shot_name="following")
    scenario("plans", "/settings", steps=["window.__byText('button', 'See plans').click()"], shot_name=None)
    scenario("onboarding", "/", init=["localStorage.removeItem('finn.onboarded.v1')"], wait=4)
    scenario(
        "theme-switch",
        "/settings",
        wait=4,
        contrast=False,
        checks=[
            (
                "Dark is applied at once and remembered, and Light switches back",
                later(
                    "(() => { window.__byText('[role=radiogroup][aria-label=Theme] button', 'Dark').click(); "
                    "const dark = document.documentElement.dataset.theme === 'dark' && localStorage.getItem('finn.theme.v1') === 'dark'; "
                    "window.__byText('[role=radiogroup][aria-label=Theme] button', 'Light').click(); return dark && document.documentElement.dataset.theme === 'light'; })()"
                ),
            )
        ],
    )
    scenario(
        "theme-kept-over-device",
        "/",
        setup=["localStorage.setItem('finn.theme.v1', 'dark'); true"],
        wait=4,
        checks=[("a saved Dark choice wins over a light device@all", "document.documentElement.dataset.theme === 'dark'")],
    )
