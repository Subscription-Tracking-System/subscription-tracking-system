"""Browser regressions for #173–176 and #185–186. Use an isolated local production server."""
import argparse
import json
import secrets
from datetime import date, timedelta
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

parser = argparse.ArgumentParser()
parser.add_argument("--port", type=int, required=True)
parser.add_argument("--axe", type=Path)
parser.add_argument("--suite", choices=["full", "functional", "account-switch"], default="full")
args = parser.parse_args()
if not __debug__:
    parser.error("Assertions must be enabled")
if args.suite == "full" and not args.axe:
    parser.error("--axe is required for the full accessibility run")
origin = f"http://127.0.0.1:{args.port}"
tomorrow = (date.today() + timedelta(days=1)).isoformat()

# Only the notification boundary is controlled. Chrome provides Web Locks.
boundary = """
window.seen = []
window.answers = []
window.permissionState = 'granted'
window.deliver = async () => {}
window.Notification = class {
  static get permission() { return permissionState }
  static async requestPermission() { return window.permissionState = answers.shift() }
  constructor() { throw Error('force worker') }
}
ServiceWorkerRegistration.prototype.showNotification = async (_, options) => {
  seen.push(options.tag)
  await window.deliver(options.tag)
}
"""


def account(api, count=0, *, tags=None):
    email = secrets.token_hex(8) + "@example.com"
    response = api.post("/auth/register", data=dict(email=email, password=secrets.token_hex(16)))
    assert response.ok, response.status
    session = dict(email=email, token=response.json()["token"])
    for idx in range(count):
        sub = api.post("/subscriptions", headers={"Authorization": "Bearer " + session["token"]},
                       data=dict(name=f"Plan {idx}", price=10, currency="USD", billingCycle="MONTHLY",
                                 renewalDate=tomorrow + "T00:00:00Z"))
        assert sub.ok, sub.status
        if tags is not None:
            tags.add(f"P|{sub.json()['id']}|{tomorrow}|{date.today().isoformat()}")
    return session


def page_for(ctx, session, lang, setup=""):
    p = ctx.new_page()
    p.set_default_timeout(8000)
    p.add_init_script(boundary + """
      localStorage.setItem('sts.lang', %s)
      localStorage.setItem('sts.session', JSON.stringify(%s))
    """ % (json.dumps(lang), json.dumps(session)) + setup)
    p.goto(origin)
    p.wait_for_function("async () => !!(await navigator.serviceWorker.getRegistration())?.active")
    p.evaluate("Object.assign(document.documentElement.dataset, {theme:'light', glass:'solid'})")
    return p


def dialog(p, tr):
    p.get_by_role("button", name="Bildirimler" if tr else "Notifications", exact=True).first.click()
    expect(p.get_by_role("dialog")).to_have_attribute("aria-busy", "false")
    return p.get_by_role("button", name="Deneme bildirimi gönder" if tr else "Send a test notification")


def permission_and_order(ctx, api, lang):
    tr = lang == "tr-TR"
    p = page_for(ctx, account(api), lang)
    p.evaluate("window.permissionState='default'; window.answers=['default','default','granted']")
    send = dialog(p, tr)
    alert = p.locator('.modal [role=alert]')
    status = p.locator('.modal [role=status]')
    for remaining in [2, 1]:
        send.click()
        p.wait_for_function(f"answers.length === {remaining}")
        expect(alert).to_contain_text("henüz izin verilmedi" if tr else "not allowed yet")
        assert p.evaluate("seen.length === 0 && Notification.permission === 'default'")
    # Older worker succeeds after a newer rejection. Its success must stay invisible.
    p.evaluate("() => { window.deliver = () => new Promise(resolve => window.finish = resolve) }")
    send.click()
    p.wait_for_function("typeof window.finish === 'function'")
    expect(alert).to_have_count(0)
    print("S4-D156", lang, "PASS")
    p.evaluate("() => { window.deliver = async () => { throw Error('controlled rejection') } }")
    send.click()
    expect(alert).to_contain_text("göstermedi" if tr else "did not show")
    p.evaluate("async () => { finish(); await new Promise(requestAnimationFrame); await new Promise(requestAnimationFrame) }")
    expect(status).to_have_count(0)
    expect(alert).to_contain_text("göstermedi" if tr else "did not show")
    assert p.evaluate("seen.length === 2 && answers.length === 0")
    print("S4-D155", lang, "PASS")


def mixed_delivery(ctx, api):
    owner_tags, other_tags = set(), set()
    owner = account(api, 2, tags=owner_tags)
    other = account(api, 1, tags=other_tags)
    assert len(owner_tags | other_tags) == 3
    enable = "localStorage.setItem('sts.notify.browser','1');"
    a = page_for(ctx, owner, "en-US", enable + """
      window.deliver = async tag => {
        if (tag === seen[0]) await new Promise((_, reject) => window.failOne = reject)
      }
    """)
    a.wait_for_function("seen.length === 2 && Object.keys(JSON.parse(localStorage['sts.notify.shown'] || '{}')).length === 1")
    failed, accepted = a.evaluate("seen")
    assert {failed, accepted} == owner_tags
    # A different account with the same service name can deliver during A's pending call.
    b = page_for(ctx, other, "tr-TR", enable)
    # Either tab can win following the session change. A map entry alone hides duplicate requests.
    b.wait_for_function("Object.keys(JSON.parse(localStorage['sts.notify.shown'])).length === 2")
    b.wait_for_timeout(700)  # Same observation window as the 18 December reproduction.
    first, second = a.evaluate("seen"), b.evaluate("seen")
    print("requests", first, second)
    tags = first + second
    assert len(tags) == len(set(tags)) == 3, "duplicate or missing reminder"
    other_tag, = other_tags
    assert first[:2] == [failed, accepted] and first[2:] + second == [other_tag]
    assert set(b.evaluate("Object.keys(JSON.parse(localStorage['sts.notify.shown']))")) == {accepted, other_tag}
    print("switch winner", "B" if second else "A")
    a.evaluate("failOne(Error('controlled failure'))")
    a.wait_for_function("async () => !(await navigator.locks.query()).held.some(x => x.name.includes(seen[0]))")
    # Avoid an additional retry triggered by session storage events in the old tabs.
    a.close()
    b.close()
    c = page_for(ctx, owner, "en-US", enable)
    c.wait_for_function("Object.keys(JSON.parse(localStorage['sts.notify.shown'])).length === 3")
    assert c.evaluate("seen") == [failed]
    assert set(c.evaluate("Object.keys(JSON.parse(localStorage['sts.notify.shown']))")) == {failed, accepted, other_tag}
    print("S4-D160 mixed outcomes and account switch PASS")


def audit(p, case):
    p.add_script_tag(path=str(args.axe))
    p.locator(".modal .ok-text").scroll_into_view_if_needed()
    p.evaluate("document.fonts.ready.then(() => true)")
    results = p.evaluate("""async () => {
      const r = await axe.run(document, {runOnly:['color-contrast','aria-allowed-role','aria-dialog-name']})
      return ['violations','incomplete','passes'].flatMap(group => r[group].flatMap(rule =>
        rule.nodes.filter(n => document.querySelector(n.target[0])?.matches(
          rule.id === 'color-contrast' ? '.ok-text' : '[role=dialog]'))
          .map(n => [rule.id, group, n.failureSummary || ''])))
    }""")
    print(case, results)
    if "183" in case:
        for rule in ("aria-allowed-role", "aria-dialog-name"):
            states = [r[1] for r in results if r[0] == rule]
            print("S4-D183", rule, states or ["INCOMPLETE"])
            if not states:
                results.append([rule, "incomplete", "No result for the dialog"])
    if any(row[1] == "violations" for row in results):
        return "FAIL"
    if not any(row[0] == "color-contrast" for row in results):
        return "INCOMPLETE"
    if any(row[1] == "incomplete" for row in results):
        return "INCOMPLETE"
    return "PASS"


def notification_form(p, lang):
    modal = p.get_by_role("dialog")
    expect(modal).to_have_attribute("aria-modal", "true")
    expect(modal.locator("form")).to_have_count(1)
    field = modal.locator("#n-email")
    sent = []
    p.on("request", lambda r: sent.append(r.method) if r.method == "PUT" else None)
    field.fill("invalid")
    modal.locator("button[type=submit]").click()
    expect(modal.get_by_role("alert")).to_be_visible()
    expect(field).to_be_focused()
    assert not sent
    field.fill("qa@example.com")
    with p.expect_response(lambda r: r.request.method == "PUT") as response:
        modal.locator("button[type=submit]").click()
    assert response.value.ok and sent == ["PUT"]
    expect(modal).to_be_hidden()
    p.reload()
    dialog(p, lang == "tr-TR")
    expect(field).to_have_value("qa@example.com")
    print("S4-D183", lang, "validation and persistence PASS")


def quick(ctx, api, lang, *, functional_only=False):
    p = page_for(ctx, account(api), lang)
    p.locator(".empty button.primary").first.click()
    for idx in range(2):
        p.locator(".svc").nth(idx).click()
    p.locator(".modal-actions .primary").click()
    for idx in range(2):
        p.locator(".qs-row input[inputmode=decimal]").nth(idx).fill("10")
        p.locator(".qs-row input[type=date]").nth(idx).fill(tomorrow)
    calls = []

    def intercept(route):
        if route.request.method == "POST":
            calls.append(route.request.post_data_json["name"])
            if len(calls) == 2:
                return route.abort()
        return route.continue_()

    p.route("**/subscriptions", intercept)
    save = p.locator(".modal-actions .primary")
    save.click()
    expect(p.locator(".qs-row .err-text")).to_be_visible()
    saved = p.locator(".qs-row.done")
    expect(saved).to_have_count(1)
    expect(saved.locator("input:disabled,select:disabled")).to_have_count(4)
    expect(saved.locator(".ok-text")).to_be_visible()
    expect(p.locator(".qs-row:not(.done) input[type=date]")).to_be_enabled()
    result = "functional only" if functional_only else audit(p, "S4-D182 " + lang)
    save.click()
    expect(p.locator(".qs-rows")).to_have_count(0)
    assert len(calls) == 3 and calls[0] != calls[1] == calls[2]
    print("S4-D182", lang, result, "retry only failed row PASS")
    return result


if __name__ == "__main__":
    if args.suite == "account-switch":
        failures = []
        with sync_playwright() as pw:
            browser = pw.chromium.launch()
            api = pw.request.new_context(base_url=origin)
            for trial in range(1, 11):
                try:
                    with browser.new_context() as ctx:
                        mixed_delivery(ctx, api)
                except Exception as exc:
                    print("FAIL #160", trial, repr(exc))
                    failures.append(trial)
            api.dispose()
            browser.close()
        if failures:
            raise SystemExit(f"#160 failed trials {failures}")
        print("10/10 account-switch trials passed")
        raise SystemExit(0)

    outcomes = []
    with sync_playwright() as pw:
        browser = pw.chromium.launch()
        api = pw.request.new_context(base_url=origin)
        for locale in ["en-US", "tr-TR"]:
            with browser.new_context(viewport={"width": 393, "height": 851}) as ctx:
                permission_and_order(ctx, api, locale)
                page = page_for(ctx, account(api), locale)
                dialog(page, locale == "tr-TR").click()
                expect(page.locator(".modal .ok-text")).to_be_visible()
                if args.suite == "functional":
                    notification_form(page, locale)
                    quick(ctx, api, locale, functional_only=True)
                    continue
                outcomes.append(audit(page, "S4-D161/183 " + locale))
                notification_form(page, locale)
                outcomes.append(quick(ctx, api, locale))
        if args.suite == "full":
            with browser.new_context() as ctx:
                mixed_delivery(ctx, api)
        else:
            print("Functional only. Account switch and axe require separate runs.")
        api.dispose()
        browser.close()
    if any(result != "PASS" for result in outcomes):
        raise SystemExit("Accessibility checks require follow-up")
