"""Checks the prototype: renders every state in EN/TR at 1366x768, 768x1024, 390x844 (screens/), asserts no horizontal overflow
and verifies behaviour (fixture totals, language switch, validation, 409, pause, delete).
Usage: pip install playwright && playwright install chromium && python prototype/tests/prototype_check.py
(set CHROME_PATH to use an installed Chrome)."""
import asyncio, json, os, sys, pathlib
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
URL = 'file://' + str(ROOT / 'index.html')
OUT = ROOT / 'screens'
VIEWPORTS = {'desktop': (1366, 768), 'tablet': (768, 1024), 'mobile': (390, 844)}
STATES = ['dashboard','subscriptions','paused','add','add-errors','add-duplicate','edit','delete','empty','401','network','stress']
RESP = ['dashboard','subscriptions','add','stress']
results = []

def check(name, cond, extra=''):
    results.append((name, bool(cond), extra)); print(('PASS ' if cond else 'FAIL ') + name, extra)

OVERFLOW_JS = """() => {
  const bad = [];
  const docOverflow = document.documentElement.scrollWidth > document.documentElement.clientWidth + 1;
  for (const el of document.querySelectorAll('.card,.btn,.sub,.badge,.chip,.modal,.banner,.up-row,.sub-name,.sub-price,.hero .amount,.input,.select')) {
    const r = el.getBoundingClientRect(); if (!r.width) continue;
    if (!el.classList.contains('hero') && el.scrollWidth > el.clientWidth + 1 && getComputedStyle(el).overflow !== 'visible') bad.push(el.className + ':scroll');
    const parent = el.closest('.card,.sub,.modal,.wrap,.banner');
    if (parent && parent !== el) { const p = parent.getBoundingClientRect(); if (r.right > p.right + 1 || r.left < p.left - 1) bad.push(el.className + ':outside ' + parent.className); }
    if (r.right > window.innerWidth + 1) bad.push(el.className + ':viewport');
  }
  return {docOverflow, bad: [...new Set(bad)]};
}"""

async def main():
    async with async_playwright() as p:
        b = await p.chromium.launch(**({'executable_path': os.environ['CHROME_PATH']} if os.environ.get('CHROME_PATH') else {}))
        # ---------- screenshots ----------
        for lang in ['en', 'tr']:
            for vp, (w, h) in VIEWPORTS.items():
                ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1)
                page = await ctx.new_page()
                errs = []
                page.on('pageerror', lambda e: errs.append(str(e)))
                for st in STATES:
                    if vp != 'desktop' and st not in RESP: continue
                    await page.goto(f'{URL}?lang={lang}&controls=0#{st}')
                    await page.reload()  # ensure hashchange not needed
                    await page.wait_for_timeout(700)
                    d = OUT / lang / vp; d.mkdir(parents=True, exist_ok=True)
                    full = st not in ('add','add-errors','add-duplicate','edit','delete')
                    await page.screenshot(path=str(d / f'{st}.png'), full_page=full)
                    o = await page.evaluate(OVERFLOW_JS)
                    check(f'no overflow {lang}/{vp}/{st}', not o['docOverflow'] and not o['bad'], json.dumps(o) if (o['docOverflow'] or o['bad']) else '')
                check(f'no JS errors {lang}/{vp}', not errs, str(errs))
                await ctx.close()

        # ---------- behaviour ----------
        ctx = await b.new_context(viewport={'width': 1366, 'height': 768})
        page = await ctx.new_page()
        await page.goto(URL + '?controls=0&lang=en'); await page.wait_for_timeout(500)
        txt = lambda sel: page.inner_text(sel)
        check('TRY total fixture', (await txt('[data-testid=total]')).replace('\xa0',' ') == 'TRY 899.50', await txt('[data-testid=total]'))
        check('active count 2', (await txt('[data-testid=active-count]')) == '2')
        await page.select_option('select[data-change=base]', 'USD'); await page.wait_for_timeout(400)
        check('USD total $17.99', (await txt('[data-testid=total]')) == '$17.99', await txt('[data-testid=total]'))
        await page.select_option('select[data-change=base]', 'EUR'); await page.wait_for_timeout(400)
        check('EUR total €16.06', (await txt('[data-testid=total]')) == '€16.06', await txt('[data-testid=total]'))
        await page.select_option('select[data-change=base]', 'TRY'); await page.wait_for_timeout(400)
        # language switch without reload keeps state
        await page.click('button[data-lang=tr-TR]'); await page.wait_for_timeout(200)
        check('TR total formatting', (await txt('[data-testid=total]')).replace('\xa0',' ') == '₺899,50', await txt('[data-testid=total]'))
        check('html lang tr', await page.evaluate('document.documentElement.lang') == 'tr')
        check('lang saved', await page.evaluate("localStorage.getItem('sts.lang')") == 'tr-TR')
        await page.click('button[data-lang=en-US]'); await page.wait_for_timeout(200)
        # add flow
        await page.click('.page-head [data-action=add]'); await page.fill('#f-name', 'Spotify'); await page.fill('#f-price', '99.99'); await page.select_option('#f-currency', 'TRY')
        await page.click('.modal button[type=submit]'); await page.wait_for_timeout(600)
        check('added: count 3', (await txt('[data-testid=active-count]')) == '3')
        check('added: total TRY 999.49', (await txt('[data-testid=total]')).replace('\xa0',' ') == 'TRY 999.49', await txt('[data-testid=total]'))
        # duplicate
        await page.click('.page-head [data-action=add]'); await page.fill('#f-name', '  NETFLIX '); await page.fill('#f-price', '5')
        await page.click('.modal button[type=submit]'); await page.wait_for_timeout(500)
        check('duplicate 409 error shown', 'already exists' in (await txt('#err-name')))
        await page.click('[data-action=close-modal]')
        # invalid
        await page.click('.page-head [data-action=add]'); await page.fill('#f-price', '-1')
        await page.click('.modal button[type=submit]'); await page.wait_for_timeout(300)
        check('client validation shows name+price errors', await page.locator('.err-text').count() >= 2)
        await page.keyboard.press('Escape')
        # pause then total excludes
        await page.click('button[data-view=subscriptions]'); await page.click('[data-testid=sub-SUB-8091] [data-status=PAUSED]'); await page.wait_for_timeout(500)
        await page.click('button[data-view=dashboard]'); await page.wait_for_timeout(200)
        check('pause excludes Netflix: TRY 199.99', (await txt('[data-testid=total]')).replace('\xa0',' ') == 'TRY 199.99', await txt('[data-testid=total]'))
        # delete
        await page.click('button[data-view=subscriptions]'); await page.click('[data-testid=sub-SUB-8093] [data-action=delete]'); await page.click('[data-action=confirm-delete]'); await page.wait_for_timeout(500)
        check('deleted row gone', await page.locator('[data-testid=sub-SUB-8093]').count() == 0)
        # edit with nothing changed
        await page.click('[data-testid=sub-SUB-8092] [data-action=edit]'); await page.click('.modal button[type=submit]'); await page.wait_for_timeout(200)
        check('edit nothing changed message', 'at least one field' in (await txt('.modal .err-text')))
        await ctx.close(); await b.close()
    fails = [r for r in results if not r[1]]
    print(f'\n{len(results)-len(fails)}/{len(results)} checks passed'); sys.exit(1 if fails else 0)
asyncio.run(main())
