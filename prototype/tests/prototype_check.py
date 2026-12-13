"""Checks the prototype: renders every state in EN/TR at 1366x768, 768x1024, 390x844 (screens/), records the clickable areas of
every frame (figma/hotspots.json, used by the Figma plugin), asserts no horizontal overflow
and verifies behaviour (fixture totals, language switch, validation, 409, pause, delete).
Usage: pip install playwright && playwright install chromium && python prototype/tests/prototype_check.py
(set CHROME_PATH to use an installed Chrome).
Set SCREENS_OUT=<dir> to render the frames into another folder and leave screens/ and figma/hotspots.json
untouched: the committed frames are the approved Sprint 2 baseline that the Figma file was built from."""
import asyncio, json, os, sys, pathlib
from playwright.async_api import async_playwright

ROOT = pathlib.Path(__file__).resolve().parents[1]
URL = 'file://' + str(ROOT / 'index.html')
OUT = pathlib.Path(os.environ['SCREENS_OUT']) if os.environ.get('SCREENS_OUT') else ROOT / 'screens'
EXPORT = not os.environ.get('SCREENS_OUT')
VIEWPORTS = {'desktop': (1366, 768), 'tablet': (768, 1024), 'mobile': (390, 844)}
STATES = ['dashboard','subscriptions','paused','add','add-errors','add-duplicate','edit','delete','empty','401','network','stress']
MODAL_STATES = {'add', 'add-errors', 'add-duplicate', 'edit', 'delete'}
HOTSPOTS = {}

HOTSPOT_JS = """() => [...document.querySelectorAll('[data-action],button[type=submit]')].map(el => {
  const r = el.getBoundingClientRect(), cs = getComputedStyle(el), d = el.dataset;
  return {action: d.action || 'submit', view: d.view || '', filter: d.filter || '', status: d.status || '', lang: d.lang || '', from: d.from || '',
          text: (el.innerText || '').trim().replace(/\\s+/g, ' ').slice(0, 40),
          x: r.left + scrollX, y: r.top + scrollY, w: r.width, h: r.height,
          visible: r.width > 0 && r.height > 0 && cs.visibility !== 'hidden'};
}).filter(e => e.visible)"""

def target_of(lang, state, e):
    """Where a click on this element leads in the prototype (None = not a navigation)."""
    a = e['action']
    if state in MODAL_STATES:
        if a in ('close-modal', 'close-dialog', 'confirm-delete'): return (lang, 'subscriptions')
        if a == 'status': return (lang, 'subscriptions') if e['from'] == 'dialog' else None
        if a == 'submit': return (lang, 'add-errors' if state == 'add' else 'subscriptions')
        return None
    if a == 'nav': t = (lang, e['view'])
    elif a == 'lang': t = ('tr' if e['lang'] == 'tr-TR' else 'en', state)
    elif a == 'add': t = (lang, 'add')
    elif a == 'edit': t = (lang, 'edit')
    elif a == 'delete': t = (lang, 'delete')
    elif a == 'status': t = (lang, 'paused' if e['status'] == 'PAUSED' else 'subscriptions')
    elif a == 'filter':
        dest = 'paused' if e['filter'] == 'PAUSED' else ('subscriptions' if e['filter'] == 'ALL' else None)
        t = (lang, dest) if dest else None
    elif a in ('retry', 'dismiss'): t = (lang, 'dashboard')
    else: return None
    return None if t is None or t == (lang, state) else t

async def record_hotspots(page, lang, vp, state, size):
    items = []
    for e in await page.evaluate(HOTSPOT_JS):
        t = target_of(lang, state, e)
        if not t: continue
        x, y, w, h = e['x'], e['y'], e['w'], e['h']
        if x >= size['width'] or y >= size['height']: continue
        items.append({'x': round(x, 1), 'y': round(y, 1), 'w': round(min(w, size['width'] - x), 1), 'h': round(min(h, size['height'] - y), 1),
                      'to': f'{t[0]}/{vp}/{t[1]}', 'label': e['text'] or e['action']})
    HOTSPOTS.setdefault(lang, {}).setdefault(vp, {})[state] = items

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
                ctx = await b.new_context(viewport={'width': w, 'height': h}, device_scale_factor=1, locale='tr-TR' if lang == 'tr' else 'en-US')
                page = await ctx.new_page()
                errs = []
                page.on('pageerror', lambda e: errs.append(str(e)))
                for st in STATES:
                    await page.goto(f'{URL}?lang={lang}&controls=0#{st}')
                    await page.reload()  # ensure hashchange not needed
                    await page.wait_for_timeout(700)
                    d = OUT / lang / vp; d.mkdir(parents=True, exist_ok=True)
                    full = st not in ('add','add-errors','add-duplicate','edit','delete')
                    await page.screenshot(path=str(d / f'{st}.png'), full_page=full)
                    dims = await page.evaluate('() => ({width: document.documentElement.scrollWidth, height: document.documentElement.scrollHeight})') if full else {'width': w, 'height': h}
                    await record_hotspots(page, lang, vp, st, dims)
                    o = await page.evaluate(OVERFLOW_JS)
                    check(f'no overflow {lang}/{vp}/{st}', not o['docOverflow'] and not o['bad'], json.dumps(o) if (o['docOverflow'] or o['bad']) else '')
                check(f'no JS errors {lang}/{vp}', not errs, str(errs))
                await ctx.close()

        # ---------- hotspots for the Figma plugin ----------
        import struct
        def png_size(f):
            with open(f, 'rb') as fh: head = fh.read(24)
            return struct.unpack('>II', head[16:24])
        frames = {f'{l}/{v}/{s}' for l in HOTSPOTS for v in HOTSPOTS[l] for s in HOTSPOTS[l][v]}
        for l in HOTSPOTS:
            for v in HOTSPOTS[l]:
                for st, items in HOTSPOTS[l][v].items():
                    iw, ih = png_size(OUT / l / v / f'{st}.png')
                    bad = [i for i in items if i['to'] not in frames or i['x'] + i['w'] > iw + 1 or i['y'] + i['h'] > ih + 1]
                    check(f'hotspots valid {l}/{v}/{st} ({len(items)})', items and not bad, str(bad[:2]))
        if EXPORT:
          (ROOT / 'figma').mkdir(exist_ok=True)
          (ROOT / 'figma' / 'hotspots.json').write_text(json.dumps(HOTSPOTS, ensure_ascii=False, indent=1, sort_keys=True), encoding='utf-8')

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
        await page.keyboard.press('Escape')

        # ---------- Sprint 2 QA findings, steps from issues #53, #54, #55 (390 x 844) ----------
        m = await b.new_context(viewport={'width': 390, 'height': 844})
        page = await m.new_page()
        await page.goto(URL + '?controls=0&lang=en#dashboard'); await page.wait_for_timeout(500)
        active = lambda: page.evaluate("() => { const a = document.activeElement; return a ? (a.id || a.dataset.action || a.tagName) : null; }")
        # #53: enter data, switch to TR inside the open form (keyboard), values stay
        await page.focus('.page-head [data-action=add]'); await page.keyboard.press('Enter'); await page.wait_for_timeout(200)
        await page.fill('#f-name', 'QA Spotify'); await page.fill('#f-price', '99.99')
        await page.focus('#m-lang-tr'); await page.keyboard.press('Enter'); await page.wait_for_timeout(200)
        check('#53 form title switched to TR', (await txt('#mt')) == 'Abonelik ekle', await txt('#mt'))
        check('#53 name kept after language switch', await page.input_value('#f-name') == 'QA Spotify')
        check('#53 price kept after language switch', await page.input_value('#f-price') == '99.99')
        check('#53 focus stays on the language button', await active() == 'm-lang-tr', str(await active()))
        await page.fill('#f-name', ''); await page.click('.modal button[type=submit]'); await page.wait_for_timeout(200)
        await page.fill('#f-name', 'QA Spotify')
        await page.focus('#m-lang-en'); await page.keyboard.press('Enter'); await page.wait_for_timeout(200)
        check('#53 shown validation message follows the language', 'Enter a service name.' in (await txt('#err-name')), await txt('#err-name'))
        check('#53 backdrop click keeps a form with input', await page.evaluate("() => { const o = document.querySelector('.overlay'); o.click(); return !!document.querySelector('.modal'); }"))
        # #54: Tab after Save wraps inside the dialog; background is inert
        await page.focus('.modal button[type=submit]'); await page.keyboard.press('Tab')
        check('#54 Tab after Save stays in dialog', await page.evaluate("document.querySelector('.modal').contains(document.activeElement)"), str(await active()))
        await page.keyboard.press('Shift+Tab')
        check('#54 Shift+Tab from first control goes to Save', await page.evaluate("document.activeElement.type === 'submit'"), str(await active()))
        reached = set()
        for _ in range(25):
            await page.keyboard.press('Tab')
            reached.add(await page.evaluate("document.querySelector('.modal').contains(document.activeElement)"))
        check('#54 25 Tab presses never leave the dialog', reached == {True}, str(reached))
        check('#54 header and main are inert', await page.evaluate("document.querySelector('header').inert && document.querySelector('main').inert"))
        # #55: Escape closes and returns focus to the opener
        await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
        check('#55 Escape closes the dialog', await page.locator('.modal').count() == 0)
        check('#55 focus back on Add subscription', await active() == 'add', str(await active()))
        check('#55 background no longer inert', await page.evaluate("!document.querySelector('header').inert && !document.querySelector('main').inert"))
        await page.click('button[data-view=subscriptions]')
        await page.focus('[data-testid=sub-SUB-8092] [data-action=delete]'); await page.keyboard.press('Enter'); await page.wait_for_timeout(200)
        check('#55 delete dialog starts on Keep', await active() == 'd-keep', str(await active()))
        await page.keyboard.press('Escape'); await page.wait_for_timeout(200)
        check('#55 Escape returns focus to the row Delete button', await page.evaluate("document.activeElement.matches('[data-testid=sub-SUB-8092] [data-action=delete]')"), str(await active()))
        await page.keyboard.press('Enter'); await page.wait_for_timeout(200)
        await page.click('[data-action=confirm-delete]'); await page.wait_for_timeout(500)
        check('#55 after delete focus moves to the page heading', await active() == 'page-title', str(await active()))
        await m.close(); await b.close()
    fails = [r for r in results if not r[1]]
    print(f'\n{len(results)-len(fails)}/{len(results)} checks passed'); sys.exit(1 if fails else 0)
asyncio.run(main())
