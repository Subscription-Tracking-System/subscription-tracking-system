"""Cross-tab control and instrumented switch trials, in addition to the ten uninstrumented trials."""
from playwright.sync_api import sync_playwright
import json
import browser_cases as cases

trace = """
window.qaTrace = []
const originalRequest = navigator.locks.request.bind(navigator.locks)
navigator.locks.request = (key,options,callback) => originalRequest(key,options,async lock=>{
    const record = phase => qaTrace.push([Date.now(),phase,key,localStorage['sts.notify.shown']])
    record(lock ? 'held' : 'busy')
    try { return await callback(lock) } finally { record('end') }
})
"""

def control(ctx, api):
    session = json.dumps(cases.account(api, 1))
    pages = [ctx.new_page(), ctx.new_page()]
    for page in pages:
        page.add_init_script(cases.boundary + """
        localStorage.setItem('sts.notify.browser','1')
        localStorage.setItem('sts.session',JSON.stringify(%s))
        window.deliver = () => new Promise(r=>setTimeout(r,350))
        """ % session)
        page.goto(cases.origin, wait_until="commit")
    for page in pages:
        page.wait_for_function("document.querySelector('.controls') && localStorage['sts.notify.shown']")
    pages[0].wait_for_function("Object.keys(JSON.parse(localStorage['sts.notify.shown'])).length===1")
    pages[1].wait_for_timeout(700)
    tags = [tag for page in pages for tag in page.evaluate("seen")]
    print("same account", tags)
    assert len(tags)==1
    assert pages[0].evaluate("Object.keys(JSON.parse(localStorage['sts.notify.shown']))")==tags

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    api = pw.request.new_context(base_url=cases.origin)
    failures = []
    for label, count, check in [('control',5,control), ('instrumented',3,cases.mixed_delivery)]:
        for i in range(count):
            with browser.new_context() as ctx:
                if label=='instrumented':
                    ctx.add_init_script(trace)
                try:
                    check(ctx,api)
                    print(label,i+1,'PASS')
                except Exception as error:
                    failures.append((label,i+1))
                    print(label,i+1,'FAIL',repr(error))
                finally:
                    for page in ctx.pages:
                        print('trace',page.evaluate('window.qaTrace || []'))
    browser.close()
if failures:
    raise SystemExit(str(failures))
