"""Supplemental browser tests. Use the local runner's fresh loopback server."""
from pathlib import Path
import sys, csv, json, itertools, importlib.util
from playwright.sync_api import sync_playwright, expect

kit=Path(__file__).resolve().parent
qa=kit.parents[2]
dest=Path(sys.argv.pop(1))
spec=importlib.util.spec_from_file_location('draft',qa/'docs/final/regression-drafts/browser_cases.py')
f=importlib.util.module_from_spec(spec)
spec.loader.exec_module(f)
probe=(kit/'visibility.js').read_text(encoding='utf-8-sig')
baseline=list(csv.DictReader((qa/'docs/final/evidence/167/six-incomplete.csv').open(encoding='utf8')))
observed=[]
scans=[]
def save():
 for key,rows in [('geometry',observed),('scans',scans)]:
  (dest/(key+'.json')).write_text(json.dumps(rows,indent=1),encoding='utf8')
def inspect(p,lang,quick):
 p.add_script_tag(path=str(f.args.axe))
 p.add_style_tag(content='html {scroll-behavior:auto!important}')
 for w,t,g in itertools.product([393,768,1366],['light','dark'],['glass','solid']):
  key=('quick-' if quick else '')+f'{lang[:2]}-{w}-{t}-{g}'
  p.set_viewport_size(dict(width=w,height={393:851,768:1024,1366:768}[w]))
  p.evaluate("a=>Object.assign(document.documentElement.dataset,a)",dict(theme=t,glass=g))
  p.locator('.modal .ok-text').scroll_into_view_if_needed()
  p.wait_for_timeout(420)
  data=p.evaluate("""async()=>{const r=await axe.run();return Object.fromEntries(['violations','incomplete'].map(k=>[k,r[k].flatMap(rule=>rule.nodes.map(n=>[rule.id,n.target.join(' ')]))]))}""")
  scans.append(dict(view=key,**data))
  p.screenshot(path=dest/(key+'.png'))
  targets=[x['selector'] for x in baseline if x['view']==key]
  for sel in targets:
   el=p.locator(sel)
   row=dict(view=key,selector=sel)
   observed.append(row)
   if el.count()!=1:
    row['error']='selector missing or ambiguous'
   else:row['initial']=el.evaluate(probe)
  for row in observed:
   if row['view']!=key or 'error' in row:continue
   el=p.locator(row['selector'])
   try:
    el.scroll_into_view_if_needed(timeout=2500)
    p.wait_for_timeout(100)
    row['after']=el.evaluate(probe)
    if not row['after']['visible'] or not row['initial']['visible']:
     row['shot']=key+'-'+str(observed.index(row))+'.png'
     p.screenshot(path=dest/row['shot'])
   except Exception as ex:row['error']=type(ex).__name__
  print(key,len(targets),len(data['violations']),len(data['incomplete']),flush=True)
  save()
 return 'RECORDED'

with sync_playwright() as pw:
 browser=pw.chromium.launch()
 api=pw.request.new_context(base_url=f.origin)
 print('Chromium',browser.version,flush=True)
 for lang in ['en-US','tr-TR']:
  with browser.new_context(**pw.devices['Pixel 5']) as ctx:
   f.permission_and_order(ctx,api,lang)
   p=f.page_for(ctx,f.account(api),lang)
   f.dialog(p,lang=='tr-TR').click()
   expect(p.locator('.modal .ok-text')).to_be_visible()
   inspect(p,lang,False)
   f.notification_form(p,lang)
  with browser.new_context(**pw.devices['Pixel 5']) as ctx:
   f.audit=lambda p,case:inspect(p,lang,True)
   f.quick(ctx,api,lang)
 # Account-switch and same-account controls run separately, even if axe requires review.
 api.dispose()
 browser.close()
assert len(scans)==48 and len(observed)==len(baseline)==152
summary=dict(views=len(scans),violations=sum(len(x['violations']) for x in scans),incomplete=sum(len(x['incomplete']) for x in scans),geometryReview=sum(not x.get('after',{}).get('visible') for x in observed))
(dest/'summary.json').write_text(json.dumps(summary))
print(summary)
if summary['violations']:raise SystemExit(1)
if summary['incomplete'] or summary['geometryReview']:raise SystemExit(2)
