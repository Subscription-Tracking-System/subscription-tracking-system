"""End-to-end acceptance run of the MVP: the real React UI talking to the real Express API in a real browser.

Start a FRESH backend (in-memory data), then run this script. Either
  * one process serving UI + API (as in production):
        cd src/frontend && npm run build
        cd src/backend && npm run build && STATIC_DIR=../frontend/dist npm start
        E2E_URL=http://127.0.0.1:8000/ python src/frontend/e2e/smoke_test.py
  * or the dev servers: `npm run dev` in src/backend and in src/frontend, then
        python src/frontend/e2e/smoke_test.py            (default E2E_URL http://127.0.0.1:5173/)

Optional: E2E_SHOTS=<folder> saves a screenshot per step (evidence), CHROME_PATH=<chrome> uses an installed Chrome.
Requires: pip install playwright (and `playwright install chromium` unless CHROME_PATH is set).
Covers US-01..US-06, the CRUD operations and status changes, the dashboard maths, issues #53, #54, #55
and the Sprint 3 features 1-8 (categories, trials, calendar and reminders, savings assistant, forecast,
simulator, budget, popular services)."""
import asyncio, os, pathlib, sys
from playwright.async_api import async_playwright

URL = os.environ.get('E2E_URL', 'http://127.0.0.1:5173/')
SHOTS = pathlib.Path(os.environ['E2E_SHOTS']) if os.environ.get('E2E_SHOTS') else None
results = []


def check(name, cond, extra=''):
    results.append(bool(cond))
    print(('PASS ' if cond else 'FAIL ') + name, extra if not cond else '')


async def main():
    async with async_playwright() as p:
        browser = await p.chromium.launch(**({'executable_path': os.environ['CHROME_PATH']} if os.environ.get('CHROME_PATH') else {}))
        ctx = await browser.new_context(viewport={'width': 1366, 'height': 768}, locale='en-US')
        pg = await ctx.new_page()
        errors, requests = [], []
        pg.on('pageerror', lambda e: errors.append(str(e)))
        pg.on('console', lambda m: errors.append(m.text) if m.type == 'error' else None)
        pg.on('request', lambda r: requests.append(r) if '/subscriptions' in r.url or '/dashboard' in r.url else None)

        step = 0
        async def shot(name):
            nonlocal step
            if SHOTS:
                step += 1
                SHOTS.mkdir(parents=True, exist_ok=True)
                await pg.screenshot(path=str(SHOTS / f'{step:02d}-{name}.png'), full_page=True)

        text = lambda sel: pg.inner_text(sel)

        async def total():
            return (await text('[data-testid=total]')).replace('\xa0', ' ').replace(' ', ' ')

        async def settle(ms=450):
            await pg.wait_for_timeout(ms)

        async def nav(i):
            await pg.click(f'nav button:nth-child({i})'); await settle(250)

        async def add(name, price, cur, cyc, date='2026-12-01'):
            await pg.click('.page-head .btn.primary')
            await pg.fill('#f-name', name); await pg.fill('#f-price', price)
            await pg.select_option('#f-currency', cur); await pg.select_option('#f-cycle', cyc); await pg.fill('#f-date', date)
            await pg.click('.modal button[type=submit]'); await settle()

        def row(name):
            return pg.locator('article.sub', has=pg.locator('.sub-name', has_text=name))

        await pg.goto(URL); await settle(900)
        # ---------- v0.6.0 local accounts: sign-up, wrong password, sign-in ----------
        check('sign-in screen without a session', await text('h1') == 'Sign in')
        email = f'e2e-{os.getpid()}@example.com'
        await pg.click('text=Create one'); await pg.fill('#a-email', email); await pg.fill('#a-password', 'correct horse 1')
        await pg.click('form button[type=submit]'); await settle(900)
        check('sign-up signs the user in', await pg.locator('button[aria-label="Sign out"]').count() == 1)
        await pg.click('button[aria-label="Sign out"]'); await settle(300)
        await pg.fill('#a-email', email); await pg.fill('#a-password', 'wrong password'); await pg.click('form button[type=submit]'); await settle()
        check('wrong password is refused', 'incorrect' in await text('[role=alert]'), await text('[role=alert]'))
        await pg.fill('#a-password', 'correct horse 1'); await pg.click('form button[type=submit]'); await settle(900)
        # ---------- empty state, auth + language headers ----------
        check('empty state on a fresh backend', await text('.empty h2') == 'No subscriptions yet')
        api_calls = [r for r in requests if r.url.split('?')[0].endswith(('/subscriptions', '/dashboard/summary'))]
        check('UI sends Bearer token and exact Accept-Language en-US (NFR-CMP-02)',
              api_calls and all(r.headers.get('authorization', '').startswith('Bearer ') and r.headers.get('accept-language') == 'en-US' for r in api_calls))
        await shot('empty')

        # ---------- US-02 create (POST) and US-03 dashboard ----------
        await add('Netflix', '15.99', 'USD', 'MONTHLY')
        await add('Annual Cloud Plan', '1200', 'TRY', 'YEARLY')
        check('US-03 total TRY 899.50 (15.99 USD x 50 + 1200 / 12)', await total() == 'TRY 899.50', await total())
        check('US-03 active count 2', await text('[data-testid=active-count]') == '2')
        await shot('dashboard-try')

        # ---------- US-06 base currency ----------
        await pg.select_option('header select', 'USD'); await settle()
        check('US-06 USD total $17.99', await total() == '$17.99', await total())
        await pg.select_option('header select', 'EUR'); await settle()
        check('US-06 EUR total €16.06 (16.0625 rounded half up)', await total() == '€16.06', await total())
        await shot('dashboard-eur')
        await pg.select_option('header select', 'TRY'); await settle()

        # ---------- US-02 validation (client) and 409 (API) ----------
        await pg.click('.page-head .btn.primary'); await pg.fill('#f-price', '-5'); await pg.fill('#f-date', '')
        await pg.click('.modal button[type=submit]'); await settle(200)
        check('validation: name, price and date errors shown', await pg.locator('.modal .err-text').count() == 3)
        check('validation: focus moves to the first invalid field', await pg.evaluate('document.activeElement.id') == 'f-name')
        await shot('validation')
        await pg.fill('#f-name', ' NETFLIX '); await pg.fill('#f-price', '5'); await pg.fill('#f-date', '2026-12-01')
        await pg.click('.modal button[type=submit]'); await settle()
        check('409 duplicate (trim + case-insensitive) under the name field', 'already exists' in await text('#err-name'), await text('#err-name'))
        await shot('duplicate-409')

        # ---------- #53 language switch inside the open form keeps the data ----------
        await pg.click('.modal .seg button[lang=tr]'); await settle(200)
        check('#53 form switched to TR', await text('#mt') == 'Abonelik ekle', await text('#mt'))
        check('#53 typed name kept', await pg.input_value('#f-name') == ' NETFLIX ')
        check('#53 typed price kept', await pg.input_value('#f-price') == '5')
        check('#53 error shown again in Turkish', 'zaten var' in await text('#err-name'), await text('#err-name'))
        check('US-01 language saved', await pg.evaluate("localStorage.getItem('sts.lang')") == 'tr-TR')
        await shot('form-tr-keeps-data')

        # ---------- #54 focus trap, #55 Escape returns focus ----------
        await pg.focus('.modal button[type=submit]'); await pg.keyboard.press('Tab')
        check('#54 Tab after Save stays in the dialog', await pg.evaluate("document.querySelector('.modal').contains(document.activeElement)"))
        inside = set()
        for _ in range(20):
            await pg.keyboard.press('Tab'); inside.add(await pg.evaluate("document.querySelector('.modal').contains(document.activeElement)"))
        check('#54 20 more Tab presses never reach the page behind', inside == {True})
        check('#54 page behind is inert', await pg.evaluate("document.querySelector('header').inert && document.querySelector('main').inert"))
        await pg.keyboard.press('Escape'); await settle(200)
        check('#55 Escape closes the dialog', await pg.locator('.modal').count() == 0)
        check('#55 focus is back on Add subscription', await pg.evaluate("document.activeElement.matches('.page-head .btn.primary')"))

        # ---------- US-01 whole UI in Turkish, persisted ----------
        check('US-01 heading in Turkish', await text('h1') == 'Panel')
        check('US-01 money in Turkish format', await total() == '₺899,50', await total())
        check('US-01 API called with tr-TR', requests[-1].headers.get('accept-language') == 'tr-TR')
        await pg.reload(); await settle(700)
        check('US-01 language kept after reload', await text('h1') == 'Panel')
        await shot('dashboard-tr')
        await pg.click('header .seg button[lang=en]'); await settle()

        # ---------- US-05 edit (PATCH) ----------
        await nav(2)
        await row('Netflix').get_by_role('button', name='Edit').click()
        await pg.fill('#f-price', '17.99'); await pg.click('.modal button[type=submit]'); await settle()
        await nav(1)
        check('US-05 edit price -> total TRY 999.50', await total() == 'TRY 999.50', await total())

        # ---------- status: pause, resume, mark cancelled ----------
        await nav(2)
        await row('Netflix').get_by_role('button', name='Pause').click(); await settle()
        check('pause shows PAUSED badge', 'PAUSED' == (await row('Netflix').locator('.badge').inner_text()).upper())
        await nav(1)
        check('paused subscription excluded: TRY 100.00, count 1', await total() == 'TRY 100.00' and await text('[data-testid=active-count]') == '1', await total())
        await nav(2)
        await row('Netflix').get_by_role('button', name='Resume').click(); await settle()
        await nav(1)
        check('resume counts it again: TRY 999.50', await total() == 'TRY 999.50', await total())
        await nav(2)
        await row('Annual Cloud Plan').get_by_role('button', name='Delete').click()
        await pg.click('.modal >> text=Mark as cancelled'); await settle()
        check('delete dialog offers cancel instead; status CANCELLED', 'CANCELLED' == (await row('Annual Cloud Plan').locator('.badge').inner_text()).upper())
        await nav(1)
        check('cancelled subscription excluded: TRY 899.50, count 1', await total() == 'TRY 899.50' and await text('[data-testid=active-count]') == '1', await total())
        await shot('after-status-changes')

        # ---------- US-05 delete (DELETE) and #55 focus after the row is gone ----------
        await nav(2)
        await row('Netflix').get_by_role('button', name='Delete').focus(); await pg.keyboard.press('Enter'); await settle(200)
        check('delete dialog starts on Keep subscription', await pg.evaluate("document.activeElement.textContent") == 'Keep subscription')
        await pg.click('.btn.danger-solid'); await settle()
        check('deleted row is gone', await row('Netflix').count() == 0)
        check('#55 focus moves to the page heading after the row is gone', await pg.evaluate("document.activeElement.id") == 'page-title')
        await nav(1)
        check('dashboard after delete: TRY 0.00, count 0', await total() == 'TRY 0.00' and await text('[data-testid=active-count]') == '0', await total())

        # ---------- Sprint 3 features 1-8 (contract v0.5.0) ----------
        import datetime
        today = datetime.date.today()
        day = lambda n: (today + datetime.timedelta(days=n)).isoformat()
        await nav(1)
        # 8: popular service fills name/category/currency; 2: free trial
        await pg.click('.page-head .btn.primary')
        await pg.fill('.picker input[type=search]', 'spot'); await pg.click('.svc >> text=Spotify')
        check('8 popular service fills the name', await pg.input_value('#f-name') == 'Spotify')
        check('8 and sets the category', await pg.input_value('#f-category') == 'MUSIC')
        await pg.fill('#f-price', '59.99'); await pg.fill('#f-date', day(1))
        await pg.check('.check input'); await pg.fill('#f-trial-date', day(1))
        await pg.click('.modal button[type=submit]'); await settle()
        await add('Apple Music', '80', 'TRY', 'MONTHLY', day(3))
        await pg.click('.page-head .btn.primary'); await pg.fill('#f-name', 'Microsoft 365'); await pg.fill('#f-price', '1200')
        await pg.select_option('#f-currency', 'TRY'); await pg.select_option('#f-cycle', 'YEARLY'); await pg.select_option('#f-category', 'SOFTWARE'); await pg.fill('#f-date', day(40))
        await pg.click('.modal button[type=submit]'); await settle()
        # Apple Music was added without a category: set it to MUSIC via edit
        await nav(2)
        await row('Apple Music').get_by_role('button', name='Edit').click()
        await pg.select_option('#f-category', 'MUSIC'); await pg.click('.modal button[type=submit]'); await settle()
        check('2 trial badge in the list', 'Trial ends tomorrow' in await row('Spotify').inner_text(), await row('Spotify').inner_text())
        await nav(1)
        # 1: totals and category split; monthly = 59.99 + 80 + 1200/12 = 239.99
        check('1 total TRY 239.99', await total() == 'TRY 239.99', await total())
        check('1 yearly TRY 2,879.88', (await text('[data-testid=yearly]')).replace('\xa0', ' ') == 'TRY 2,879.88 per year', await text('[data-testid=yearly]'))
        legend = await pg.inner_text('.legend')
        check('1 category split shows Music and Software', 'Music' in legend and 'Software' in legend, legend)
        # 5: forecast includes the yearly plan in its month
        check('5 forecast total shown', 'Next 12 months' in await text('[data-testid=forecast-total]'))
        # 3: reminders for the next 7 days, including the trial
        rem = (await pg.inner_text('article:has(#rm-title)')).upper()
        check('3 reminder for Apple Music in 3 days', 'IN 3 DAYS' in rem and 'APPLE MUSIC' in rem, rem)
        check('3 reminder for the ending trial', 'FREE TRIAL ENDS' in rem, rem)
        # 4: savings assistant: two music subscriptions
        check('4 same-category suggestion', await pg.locator('[data-testid=insight-SAME_CATEGORY]').count() == 1)
        # 7: budget warning and exceeded
        # The dialog closes only after PUT /budget and the dashboard refresh have finished, so wait for that
        # instead of a fixed delay (E2E smoke run #94 checked while the second save was still in flight).
        async def save_budget():
            await pg.click('.modal button[type=submit]')
            await pg.wait_for_selector('.overlay', state='detached', timeout=15000); await settle(150)
        await pg.click('button:has-text("Set budget")'); await pg.fill('#b-amount', '250'); await save_budget()
        check('7 budget warning from 80%', 'close to your budget' in await text('[data-testid=budget]'), await text('[data-testid=budget]'))
        await pg.click('[data-testid=budget] >> text=Change'); await pg.fill('#b-amount', '200'); await save_budget()
        check('7 budget exceeded', 'Budget exceeded' in await text('[data-testid=budget]'), await text('[data-testid=budget]'))
        check('4 budget exceeded suggestion', await pg.locator('[data-testid=insight-BUDGET_EXCEEDED]').count() == 1)
        await shot('features-dashboard')
        # 3: calendar
        await nav(3)
        found = False
        for _ in range(3):
            if await pg.locator(f'[data-day="{day(3)}"]').count():
                found = 'Apple Music' in await pg.inner_text(f'[data-day="{day(3)}"]'); break
            await pg.click('.cal-head .btn >> nth=1'); await settle(200)
        check('3 calendar shows the payment on its day', found)
        await shot('features-calendar')
        # 6: simulator, nothing stored
        await nav(4); await settle(400)
        await pg.click('.sim-row:has-text("Apple Music") .switch'); await settle(400)
        check('6 simulator saving TRY 80.00 per month', (await text('[data-testid=sim-month]')).replace('\xa0', ' ') == 'TRY 80.00', await text('[data-testid=sim-month]'))
        await shot('features-simulator')
        await nav(1)
        check('6 simulation stored nothing', await total() == 'TRY 239.99', await total())

        # #69: reminder settings and test e-mail (server without SMTP writes it to its log)
        await pg.click('button[aria-label="Notifications"]'); await settle(300)
        await pg.check('text=Remind me by e-mail'); await pg.fill('#n-email', 'furkan@example.com')
        await pg.click('.modal button[type=submit]'); await settle()
        check('69 reminder settings saved', 'Reminder settings saved' in await pg.inner_text('body'))
        await pg.click('button[aria-label="Notifications"]'); await settle(300)
        check('69 saved address is shown again', await pg.input_value('#n-email') == 'furkan@example.com')
        await pg.click('text=Send a test e-mail'); await settle()
        check('69 test e-mail accepted', 'furkan@example.com' in await pg.inner_text('.modal'), await pg.inner_text('.modal'))
        await shot('reminders-dialog')
        await pg.keyboard.press('Escape'); await settle(200)

        # ---------- responsive: no horizontal overflow on a phone ----------
        await pg.set_viewport_size({'width': 390, 'height': 844}); await nav(2); await settle(200)
        check('mobile 390 px: no horizontal scroll', await pg.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'))
        await shot('mobile-list')
        # #193: at 320 CSS px (a small phone, or 1280 px at 400% zoom) the header wraps instead of pushing
        # Sign out off screen (WCAG 1.4.10); 320 x 240 is the 400% zoom viewport of a 1280 x 960 window.
        for vw, vh in ((320, 800), (320, 240)):
            await pg.set_viewport_size({'width': vw, 'height': vh}); await nav(1); await settle(250)
            await pg.evaluate('window.scrollTo(0, 0)')
            reflow = await pg.evaluate('''() => {
              const de = document.documentElement, so = document.querySelector('button[aria-label="Sign out"]');
              const r = so.getBoundingClientRect(), hit = document.elementFromPoint(r.left + r.width / 2, r.top + r.height / 2);
              return { noScroll: de.scrollWidth <= de.clientWidth, inside: r.left >= 0 && r.right <= de.clientWidth, onTop: so.contains(hit) };
            }''')
            await pg.focus('.topbar select'); await pg.keyboard.press('Tab')
            tab_ok = await pg.evaluate('document.activeElement.getAttribute("aria-label") === "Sign out" && window.scrollX === 0')
            check(f'#193 {vw}x{vh}: no horizontal scroll, Sign out on screen and reachable by Tab',
                  reflow['noScroll'] and reflow['inside'] and reflow['onTop'] and tab_ok, f'{reflow} tab_ok={tab_ok}')
        await shot('mobile-320-header')

        unexpected = [e for e in errors if '409' not in e and '401' not in e]
        check('no unexpected console or page errors (the 409 and the wrong-password 401 are expected)', not unexpected, str(unexpected))
        await browser.close()
    print(f'{sum(results)}/{len(results)} checks passed')
    sys.exit(0 if all(results) else 1)

asyncio.run(main())
