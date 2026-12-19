"""#193 regression at native Chrome zoom and a direct CSS viewport."""
import base64
import itertools
import json
import math
import os
import tempfile
from pathlib import Path
from playwright.sync_api import sync_playwright, expect
from browser_cases import origin, account, dialog

out = Path(os.environ["QA_OUT"]) / "reflow"
out.mkdir()
probe = """() => {
 const root=document.documentElement
 const rect=e=>{
   const {left,right,top,bottom,width,height}=e.getBoundingClientRect()
   return {left,right,top,bottom,width,height}
 }
 const controls=[...document.querySelectorAll('.controls button,.controls select')]
   .filter(e=>e.getClientRects().length).map(rect)
 const collision=controls.some((a,i)=>controls.slice(i+1).some(b=>
   Math.min(a.right,b.right)-Math.max(a.left,b.left)>0.5 &&
   Math.min(a.bottom,b.bottom)-Math.max(a.top,b.top)>0.5))
 return {width:innerWidth,height:innerHeight,dpr:devicePixelRatio,client:root.clientWidth,
         scroll:root.scrollWidth,theme:root.dataset.theme,glass:root.dataset.glass,controls,collision}
}"""

def sign_in(ctx, api, lang, theme, glass):
    p=ctx.new_page()
    p.set_default_timeout(10000)
    settings={'sts.lang':lang,'sts.theme':theme,'sts.glass':glass,
              'sts.session':json.dumps(account(api))}
    p.add_init_script("Object.entries("+json.dumps(settings)+").forEach(([k,v])=>localStorage.setItem(k,v))")
    p.goto(origin)
    expect(p.locator('.controls')).to_be_visible()
    p.evaluate('document.fonts.ready.then(()=>true)')
    p.wait_for_timeout(500)
    return p

def check(ctx, api, label, lang, theme, glass):
    key=f'{label}-{lang[:2]}-{theme}-{glass}'
    page=sign_in(ctx,api,lang,theme,glass)
    result=page.evaluate(probe)
    result['view']=key
    rows.append(result)
    def shot(suffix):
        raw=cdp.send('Page.captureScreenshot',{})['data']
        (out/(key+suffix+'.png')).write_bytes(base64.b64decode(raw))
    try:
        cdp=ctx.new_cdp_session(page)
        shot('')
        assert result['width']==320 and result['dpr']==(4 if label=='zoom' else 1)
        assert (result['theme'],result['glass'])==(theme,glass)
        name='Sign out' if lang=='en-US' else 'Çıkış yap'
        sign=page.get_by_role('button',name=name,exact=True)
        expect(sign).to_be_visible()
        page.locator('.controls select').focus()
        page.keyboard.press('Tab')
        page.wait_for_timeout(350)
        shot('-tab')
        result['focused']=sign.evaluate('e=>document.activeElement===e')
        result['focusScroll']=page.evaluate('scrollX')
        result['button']=sign.bounding_box()
        page.evaluate("scrollTo({left:0,top:0,behavior:'instant'})")
        dialog(page,lang=='tr-TR')
        result['dialogOverflow']=page.get_by_role('dialog').evaluate('e=>e.scrollWidth-e.clientWidth')
        page.keyboard.press('Escape')
        expect(page.get_by_role('dialog')).to_be_hidden()
        page.locator('.controls select').focus()
        page.keyboard.press('Tab')
        expect(sign).to_be_focused()
        page.keyboard.press('Enter')
        expect(page.locator('#a-email')).to_be_visible()
        result['keyboard']=True
        if theme=='light' and glass=='solid':
            for method in ('pointer','palette'):
                other=sign_in(ctx,api,lang,theme,glass)
                try:
                    if method=='pointer':
                        other.get_by_role('button',name=name,exact=True).click()
                    else:
                        other.locator('.palette-btn').click()
                        field=other.locator('.palette input')
                        field.fill(name)
                        expect(other.locator('.palette-list')).to_contain_text(name)
                        field.press('Enter')
                    expect(other.locator('#a-email')).to_be_visible()
                    result[method]=True
                finally:
                    other.close()
        assert result['focused'] and result['focusScroll']==0
        assert result['scroll']<=result['client'] and result['dialogOverflow']<=0
        assert not result['collision'] and all(0<=c['left'] and c['right']<=result['client']
                                               for c in result['controls'])
        assert result['button']['x']+result['button']['width']<=result['client']
        result['outcome']='PASS'
    finally:
        page.close()

rows=[]
with sync_playwright() as pw:
    api=pw.request.new_context(base_url=origin)
    for label,zoom in [('base',1),('zoom',4),('direct',1)]:
        with tempfile.TemporaryDirectory() as td:
            pref=Path(td)/'Default'/'Preferences'
            pref.parent.mkdir()
            pref.write_text(json.dumps({'partition':{'default_zoom_level':{'x':math.log(zoom,1.2)}}}))
            opts={'viewport':{'width':320,'height':800}} if label=='direct' else {'no_viewport':True}
            ctx=pw.chromium.launch_persistent_context(td,channel='chrome',headless=True,
                args=['--window-size=1298,1056','--disable-background-networking'],**opts)
            if label=='base':
                page=sign_in(ctx,api,'en-US','light','solid')
                base=page.evaluate(probe)
                (out/'base.json').write_text(json.dumps(base))
                assert base['width']==1280 and base['dpr']==1, "Calibrate Chrome to 1280 CSS px at 100%"
            else:
                for args in itertools.product(['en-US','tr-TR'],['light','dark'],['solid','glass']):
                    try:
                        check(ctx,api,label,*args)
                    except Exception as exc:
                        print(label,args,'FAIL',repr(exc))
                    (out/'results.json').write_text(json.dumps(rows,indent=2))
            ctx.close()
if len(rows)!=16 or any(r.get('outcome')!='PASS' for r in rows):
    raise SystemExit('Reflow or interaction check failed. Review screenshots and DOM.')
print('16/16 reflow checks passed')
