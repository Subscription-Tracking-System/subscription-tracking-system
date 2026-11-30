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
Covers US-01..US-06, the CRUD operations and status changes, the dashboard maths, and issues #53, #54, #55."""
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

        # ---------- responsive: no horizontal overflow on a phone ----------
        await pg.set_viewport_size({'width': 390, 'height': 844}); await nav(2); await settle(200)
        check('mobile 390 px: no horizontal scroll', await pg.evaluate('document.documentElement.scrollWidth <= document.documentElement.clientWidth'))
        await shot('mobile-list')

        unexpected = [e for e in errors if '409' not in e]
        check('no unexpected console or page errors (the 409 is expected)', not unexpected, str(unexpected))
        await browser.close()
    print(f'{sum(results)}/{len(results)} checks passed')
    sys.exit(0 if all(results) else 1)

asyncio.run(main())
