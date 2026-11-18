"""Smoke test of UI + API together. Start a FRESH backend (npm run dev in src/backend/, in-memory data) and the UI (npm run dev in src/frontend/), then:
    python src/frontend/e2e/smoke_test.py"""
import asyncio, os, sys
from playwright.async_api import async_playwright
URL='http://127.0.0.1:5173/'
res=[]
def check(n,c,x=''):
    res.append(bool(c)); print(('PASS ' if c else 'FAIL ')+n,x)
async def main():
    async with async_playwright() as p:
        b=await p.chromium.launch(**({'executable_path': os.environ['CHROME_PATH']} if os.environ.get('CHROME_PATH') else {}))
        pg=await b.new_page(viewport={'width':1366,'height':768})
        errs=[]; pg.on('pageerror',lambda e:errs.append(str(e))); pg.on('console',lambda m: errs.append(m.text) if m.type=='error' else None)
        await pg.goto(URL); await pg.wait_for_timeout(800)
        check('empty state shown', await pg.locator('.empty h2').inner_text()=='No subscriptions yet')
        async def add(name,price,cur,cyc):
            await pg.click('.page-head .btn.primary'); await pg.fill('#f-name',name); await pg.fill('#f-price',price)
            await pg.select_option('#f-currency',cur); await pg.select_option('#f-cycle',cyc); await pg.fill('#f-date','2026-12-01')
            await pg.click('.modal button[type=submit]'); await pg.wait_for_timeout(500)
        await add('Netflix','15.99','USD','MONTHLY'); await add('Annual Cloud Plan','1200','TRY','YEARLY')
        t=(await pg.inner_text('[data-testid=total]')).replace('\xa0',' ')
        check('total TRY 899.50 from API', t=='TRY 899.50', t)
        check('active count 2', await pg.inner_text('[data-testid=active-count]')=='2')
        await pg.select_option('select.select','USD'); await pg.wait_for_timeout(400)
        check('USD total', (await pg.inner_text('[data-testid=total]'))=='$17.99')
        await pg.click('button[lang=tr]'); await pg.wait_for_timeout(300)
        check('TR heading', await pg.locator('h1').inner_text()=='Panel')
        check('TR money', (await pg.inner_text('[data-testid=total]')).replace('\xa0',' ')=='$17,99')
        check('localStorage lang', await pg.evaluate("localStorage.getItem('sts.lang')")=='tr-TR')
        await pg.reload(); await pg.wait_for_timeout(600)
        check('lang persists after reload', await pg.locator('h1').inner_text()=='Panel')
        # duplicate -> localized 409 from the API (TR)
        await pg.click('.page-head .btn.primary'); await pg.fill('#f-name',' netflix '); await pg.fill('#f-price','5'); await pg.fill('#f-date','2026-12-01')
        await pg.click('.modal button[type=submit]'); await pg.wait_for_timeout(500)
        check('API 409 detail in Turkish', 'zaten var' in await pg.locator('#err-name').inner_text(), await pg.locator('#err-name').inner_text())
        await pg.click('.modal .btn.ghost'); 
        # pause -> total updates
        await pg.click('nav button:nth-child(2)'); await pg.click('[data-testid^=sub-] >> nth=0 >> text=Duraklat'); await pg.wait_for_timeout(500)
        await pg.click('nav button:nth-child(1)'); await pg.wait_for_timeout(300)
        check('pause recalculates (count 1)', await pg.inner_text('[data-testid=active-count]')=='1')
        # delete
        await pg.click('nav button:nth-child(2)'); await pg.click('[data-testid^=sub-] >> nth=0 >> text=Sil'); await pg.click('.btn.danger-solid'); await pg.wait_for_timeout(500)
        check('delete leaves 1 row', await pg.locator('[data-testid^=sub-]').count()==1)
        errs=[e for e in errs if '409' not in e]; check('no unexpected console/page errors (409 is expected)', not errs, str(errs))
        await b.close()
    print(sum(res),'/',len(res)); sys.exit(0 if all(res) else 1)
asyncio.run(main())
