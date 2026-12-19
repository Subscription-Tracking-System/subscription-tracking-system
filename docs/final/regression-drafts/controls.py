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

transaction_trace = """
window.events=[]
const orig=navigator.locks.request.bind(navigator.locks)
navigator.locks.request=(k,o,f)=>orig(k,o,async l=>{
 events.push(l?'held':'busy')
 try{return await f(l)}finally{events.push('end')}
})
for(const op of ['get','put']){
 const original=IDBObjectStore.prototype[op]
 IDBObjectStore.prototype[op]=function(...args){
 const req=original.apply(this,args)
 if(this.name==='shown'){
 req.addEventListener('success',()=>events.push(op==='get'?(req.result?'hit':'miss'):'put'))
 this.transaction.addEventListener('complete',()=>events.push(op+'-commit'))
 }
 return req
 }
}
"""

def commit_order(ctx, api, reject):
    """Force a missing local mirror while retaining the browser's native IndexedDB."""
    ctx.add_init_script(transaction_trace)
    expected = set()
    session = cases.account(api, 1, tags=expected)
    enable = "localStorage.setItem('sts.notify.browser','1');"
    failure = "window.deliver=async()=>{throw Error('reject')}" if reject else ""
    a = cases.page_for(ctx, session, 'en-US', enable + failure)
    a.wait_for_function("events.includes('end')")
    a.evaluate("localStorage.removeItem('sts.notify.shown')")
    b = cases.page_for(ctx, session, 'en-US', enable)
    b.wait_for_function("events.includes('end')")
    b.wait_for_timeout(700)
    first, second = [p.evaluate('[events,seen]') for p in (a,b)]
    print('rejected' if reject else 'accepted', first, second)
    miss = ['held', 'miss', 'get-commit']
    write = miss + ['put', 'put-commit', 'end']
    if reject:
        assert first == [miss + ['end'], list(expected)]
        assert second == [write, list(expected)]
    else:
        assert first == [write, list(expected)]
        assert second == [['held', 'hit', 'get-commit', 'end'], []]


def control(ctx, api):
    expected = set()
    session = json.dumps(cases.account(api, 1, tags=expected))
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
    assert len(tags)==1 and set(tags)==expected
    assert pages[0].evaluate("Object.keys(JSON.parse(localStorage['sts.notify.shown']))")==tags

with sync_playwright() as pw:
    browser = pw.chromium.launch()
    print('Chromium', browser.version)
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
    for reject in (False, True):
        with browser.new_context() as ctx:
            try:
                commit_order(ctx, api, reject)
                print('commit order', reject, 'PASS')
            except Exception as error:
                failures.append(('commit order', reject))
                print('commit order', reject, 'FAIL', repr(error))
    browser.close()
if failures:
    raise SystemExit(str(failures))
