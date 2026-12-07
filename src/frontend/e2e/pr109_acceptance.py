"""Independent Chrome acceptance and accessibility checks for PR #109."""
import base64
import json
import os
import secrets
import socket
import subprocess
import sys
import tempfile
from datetime import date, timedelta
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from budget_boundaries import wait_for_backend
from targeted_regressions import create_account, matches

ROOT = Path(__file__).resolve().parents[3]
TEXT = json.loads((ROOT / "src/frontend/src/i18n/en.json").read_text(encoding="utf-8"))
TIMEOUT = 4000


def label(key):
    return TEXT[key]


def button(page, key):
    return page.get_by_role("button", name=label(key), exact=True)


def seed(page, token, name, price, days, category, **fields):
    reply = page.request.post("/subscriptions", headers={"Authorization": f"Bearer {token}"},
                              data={"name": name, "price": price, "currency": "TRY",
                                    "billingCycle": "MONTHLY", "category": category,
                                    "renewalDate": f"{date.today() + timedelta(days=days)}T00:00:00Z", **fields})
    assert reply.status == 201, reply.status


def nav_button(page, key):
    return page.get_by_role("navigation").locator(f'button[data-label="{label(key)}"]')


def subscriptions(page):
    nav_button(page, "nav.subscriptions").click()


def theme(page, _):
    expect(page.locator("html")).to_have_attribute("data-theme", "light")
    button(page, "theme.toDark").click()
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    page.reload()
    expect(page.locator("html")).to_have_attribute("data-theme", "dark")
    button(page, "theme.toLight").click()
    expect(page.locator("html")).to_have_attribute("data-theme", "light")
    button(page, "theme.toDark").click()


def glass(page, _):
    button(page, "glass.label").click()
    expect(page.locator("html")).to_have_attribute("data-glass", "solid")
    page.reload()
    expect(page.locator("html")).to_have_attribute("data-glass", "solid")
    button(page, "glass.label").click()
    expect(page.locator("html")).to_have_attribute("data-glass", "glass")
    page.evaluate("localStorage.removeItem('sts.glass')")
    cdp = page.context.new_cdp_session(page)
    cdp.send("Emulation.setEmulatedMedia", {"features": [
        {"name": "prefers-reduced-transparency", "value": "reduce"}]})
    page.reload()
    assert page.evaluate("matchMedia('(prefers-reduced-transparency: reduce)').matches")
    expect(page.locator("html")).to_have_attribute("data-glass", "solid")


def palette(page, _):
    page.keyboard.press("Control+k")
    dialog = page.get_by_role("dialog")
    expect(dialog).to_be_visible()
    field = dialog.locator("input")
    expect(field).to_be_focused()
    field.fill("Alpha")
    field.press("ArrowDown")
    field.press("Enter")
    expect(page.get_by_test_id("detail")).to_contain_text("Alpha")
    page.keyboard.press("Escape")
    expect(page.get_by_test_id("detail")).to_have_count(0)


def detail(page, _):
    subscriptions(page)
    page.get_by_role("link", name="Alpha").click()
    panel = page.get_by_test_id("detail")
    expect(panel).to_be_visible()
    expect(panel.get_by_test_id("detail-yearly")).to_contain_text("240")
    expect(panel.get_by_test_id("detail-countdown")).to_contain_text("3")


def navigation(page, output):
    snapshots = {}
    for width, position in ((1366, "fixed"), (768, "static"), (390, "fixed")):
        page.set_viewport_size({"width": width, "height": 844})
        nav = page.get_by_role("navigation")
        expect(nav).to_be_visible()
        if width != 768:
            expect(nav).to_have_css("position", position)
        snapshots[width] = nav.aria_snapshot()
        page.screenshot(path=output / f"navigation-{width}.png")
        for key in ("nav.subscriptions", "nav.calendar", "nav.simulator", "nav.dashboard"):
            item = nav_button(page, key)
            item.click()
            expect(item).to_have_attribute("aria-current", "page")
    (output / "navigation-accessible-names.json").write_text(json.dumps(snapshots, indent=2), encoding="utf-8")
    assert all(f'button "{label("nav.subscriptions")}"' in snapshot for snapshot in snapshots.values()), "Unexpected accessible names: see navigation-accessible-names.json"


def quick(page, _):
    button(page, "quick.open").click()
    dialog = page.get_by_role("dialog")
    dialog.locator("input[type=search]").fill("Netflix")
    dialog.get_by_role("button", name="Netflix", exact=False).click()
    assert not page.locator(".sub").count()
    dialog.get_by_role("button", name=label("quick.next").replace("{n}", "1")).click()
    dialog.locator("input[inputmode=decimal]").fill("45")
    dialog.locator("input[type=date]").fill(str(date.today() + timedelta(days=7)))
    with page.expect_response(lambda r: matches(r, "/subscriptions", "POST")) as response:
        dialog.get_by_role("button", name=label("quick.save").replace("{n}", "1")).click()
    assert response.value.status == 201
    assert response.value.request.post_data_json["name"] == "Netflix"
    subscriptions(page)
    expect(page.get_by_role("link", name="Netflix")).to_be_visible()


def summary(page, output):
    page.locator(".summary-btn").click()
    expect(page.get_by_test_id("wrapped")).to_be_visible()
    with page.expect_download() as event:
        page.get_by_role("dialog").locator("button.primary").click()
    path = output / "yearly-summary.png"
    event.value.save_as(path)
    assert path.read_bytes().startswith(b"\x89PNG\r\n\x1a\n")


def loading(page, _):
    pending = []
    page.route("**/dashboard/summary*", lambda route: pending.append(route))
    page.reload(wait_until="domcontentloaded")
    expect(page.get_by_test_id("skeleton")).to_have_attribute("aria-hidden", "true")
    expect(page.locator('[role=status][aria-busy=true]')).to_be_visible()
    assert pending, "summary request never reached the test route"
    pending[0].continue_()
    expect(page.get_by_test_id("skeleton")).to_have_count(0)


def list_csv(page, output):
    subscriptions(page)
    rows = page.locator(".sub h3")
    expect(rows).to_have_text(["Zulu", "Alpha"])
    page.locator(".list-tools select").select_option("name")
    expect(rows).to_have_text(["Alpha", "Zulu"])
    button(page, "list.groupByCategory").click()
    page.locator("input[type=search]").fill("Alpha")
    expect(rows).to_have_text(["Alpha"])
    expect(page.get_by_test_id("grouped-list")).to_be_visible()
    with page.expect_download() as event:
        button(page, "list.exportCsv").click()
    csv = output / "subscriptions.csv"
    event.value.save_as(csv)
    data = csv.read_bytes()
    assert data.startswith(b"\xef\xbb\xbf") and b"Alpha" in data and b"Zulu" not in data


def tour(page, _):
    page.locator(".tour-offer button.primary").click()
    dialog = page.get_by_role("dialog")
    expect(dialog).to_be_visible()
    for _ in range(3):
        button(dialog, "tour.next").click()
    button(dialog, "tour.done").click()
    expect(dialog).to_have_count(0)
    page.reload()
    expect(page.locator(".tour-offer")).to_have_count(0)


def period_chart_motion(page, _):
    expect(page.get_by_test_id("total")).to_contain_text("50")
    button(page, "period.year").click()
    expect(page.get_by_test_id("total-yearly")).to_contain_text("600")
    page.locator(".legend li").first.hover()
    expect(page.locator(".donut-seg.on")).to_have_count(1)
    expect(page.locator(".donut-center")).not_to_be_empty()
    page.emulate_media(reduced_motion="reduce")
    button(page, "period.month").click()
    expect(page.get_by_test_id("total")).to_contain_text("50")
    expect(page.locator(".amount.counting")).to_have_count(0)


def undo(page, _):
    subscriptions(page)
    row = page.locator(".sub").filter(has_text="Alpha")
    button(row, "action.pause").click()
    toast = page.locator(".toast")
    expect(toast.locator(".toast-time")).to_be_visible()
    event = toast.get_by_role("button", name="Undo")
    with page.expect_response(lambda r: r.request.method == "PATCH") as response:
        event.click()
    assert response.value.status == 200 and response.value.json()["status"] == "ACTIVE"
    button(row, "action.pause").click()
    expect(event).to_be_visible()
    assert toast.locator(".toast-time").evaluate("(node) => getComputedStyle(node).animationDuration") == "7s"
    expect(event).to_have_count(0, timeout=8500)


def form_focus(page, _):
    trigger = page.locator("main button.primary").first
    expect(trigger).to_contain_text("Add subscription")
    trigger.click()
    dialog = page.get_by_role("dialog")
    name = dialog.locator("#f-name")
    expect(name).to_be_focused()
    name.fill("QA keep name")
    dialog.locator("#f-price").fill("33")
    dialog.get_by_role("button", name="TR", exact=True).click()
    expect(name).to_have_value("QA keep name")
    expect(dialog.locator("#f-price")).to_have_value("33")
    for key in ("Tab", "Shift+Tab"):
        for _ in range(15):
            page.keyboard.press(key)
            assert dialog.evaluate("(node) => node.contains(document.activeElement)")
    page.keyboard.press("Escape")
    expect(dialog).to_have_count(0)
    expect(trigger).to_be_focused()


def browser_notification(page, output):
    page.context.grant_permissions(["notifications"])
    page.add_init_script("""window.qaNotifications = [];
      const NativeNotification = window.Notification;
      window.Notification = new Proxy(NativeNotification, {
        construct(target, args) {
          const native = Reflect.construct(target, args);
          window.qaNotifications.push({title: native.title, tag: native.tag, body: native.body});
          return native;
        }
      });""")
    page.reload()
    button(page, "notify.open").click()
    checkbox = page.get_by_role("checkbox", name=label("notify.browser"))
    checkbox.check()
    button(page.get_by_role("dialog"), "action.save").click()
    page.wait_for_function("window.qaNotifications.length === 2")
    notifications = page.evaluate("window.qaNotifications")
    assert any("Alpha" in item["body"] and item["tag"].startswith("P|") for item in notifications)
    assert any("QA Trial" in item["body"] and item["tag"].startswith("T|") for item in notifications)
    page.reload()
    expect(page.get_by_test_id("total")).to_be_visible()
    page.wait_for_function("Object.keys(JSON.parse(localStorage.getItem('sts.notify.shown'))).length === 2")
    assert page.evaluate("window.qaNotifications") == []
    (output / "notification-native-api.json").write_text(json.dumps({"notifications": notifications, "permission": "granted", "duplicatesAfterReload": 0, "systemToastObserved": False}, indent=2), encoding="utf-8")


def contrast_ratio(page, element, selected=False):
    item = element.evaluate("""(node, selected) => {
      const style = getComputedStyle(node);
      const box = node.getBoundingClientRect();
      const range = document.createRange();
      range.selectNodeContents(node);
      const text = range.getBoundingClientRect();
      const rect = selected
        ? {left: box.left + 8, right: box.left + Math.min(100, box.width - 24),
           top: box.top + 7, bottom: box.bottom - 7}
        : text;
      return {foreground: style.color, left: rect.left, right: rect.right,
              top: rect.top, bottom: rect.bottom, repeat: style.backgroundRepeat};
    }""", selected)
    element.evaluate("(node) => node.style.setProperty('color', 'transparent', 'important')")
    try:
        screen = base64.b64encode(page.screenshot(animations="disabled")).decode()
    finally:
        element.evaluate("(node) => node.style.removeProperty('color')")
    return page.evaluate("""async ({screen, item}) => {
      const image = new Image();
      image.src = 'data:image/png;base64,' + screen;
      await image.decode();
      const canvas = document.createElement('canvas');
      canvas.width = image.width; canvas.height = image.height;
      const context = canvas.getContext('2d');
      context.drawImage(image, 0, 0);
      const x = Math.ceil(item.left), y = Math.ceil(item.top);
      const w = Math.max(1, Math.floor(item.right) - x);
      const h = Math.max(1, Math.floor(item.bottom) - y);
      const {data} = context.getImageData(x, y, w, h);
      const linear = (v) => v <= 10.31475 ? v / 3294.6 : ((v / 255 + .055) / 1.055) ** 2.4;
      const luminance = ([r,g,b]) => .2126 * linear(r) + .7152 * linear(g) + .0722 * linear(b);
      const [r,g,b,alpha=1] = item.foreground.match(/[\\d.]+/g).map(Number);
      let min = Infinity;
      for (let p = 0; p < data.length; p += 4) {
        const bg = [data[p], data[p+1], data[p+2]];
        const fg = [r,g,b].map((value, i) => value * alpha + bg[i] * (1 - alpha));
        const a = luminance(fg), z = luminance(bg);
        min = Math.min(min, (Math.max(a,z) + .05) / (Math.min(a,z) + .05));
      }
      return {ratio: Number(min.toFixed(4)), arrowBackgroundRepeat: item.repeat};
    }""", {"screen": screen, "item": item})


def contrast(page, output):
    page.emulate_media(reduced_motion="reduce")
    samples = []
    for theme_name in ("light", "dark"):
        if theme_name == "dark":
            button(page, "theme.toDark").click()
        for surface in ("glass", "solid"):
            if surface != page.locator("html").get_attribute("data-glass"):
                button(page, "glass.label").click()
            subscriptions(page)
            page.screenshot(path=output / f"list-{theme_name}-{surface}.png")
            for name in ("Alpha", "Zulu", "Nimbus", "Daily"):
                row = page.locator(".sub").filter(has=page.get_by_role("link", name=name, exact=True))
                category = row.locator(".cat-text")
                category.scroll_into_view_if_needed()
                samples.append(dict(theme=theme_name, surface=surface, target=category.inner_text(),
                                    **contrast_ratio(page, category)))

            page.get_by_role("button", name="+ Add subscription", exact=True).click()
            dialog = page.get_by_role("dialog")
            page.screenshot(path=output / f"form-{theme_name}-{surface}.png")
            for name in ("f-currency", "f-cycle", "f-category"):
                field = dialog.locator(f"#{name}")
                field.scroll_into_view_if_needed()
                samples.append(dict(theme=theme_name, surface=surface, target=name,
                                    **contrast_ratio(page, field, selected=True)))
            page.keyboard.press("Escape")
    (output / "contrast.json").write_text(json.dumps(samples, indent=2), encoding="utf-8")
    assert all(item["ratio"] >= 4.5 for item in samples), "See contrast.json for failed samples"
    assert all(item["arrowBackgroundRepeat"] == "no-repeat" for item in samples
               if item["target"].startswith("f-")), "Unexpected select arrow repeat"


def audit(page, output, axe_path):
    records = []

    def collect(theme_name, screen, locale):
        page.evaluate("Promise.all(document.getAnimations().filter(x => x.effect.getTiming().iterations !== Infinity).map(x => x.finished.catch(() => {})))")
        page.add_script_tag(path=axe_path)
        result = page.evaluate("""async () => {
            const result = await axe.run({runOnly: {type:'tag', values:
              ['wcag2a','wcag2aa','wcag21a','wcag21aa','wcag22aa']}});
            return {version: result.testEngine.version, passes: result.passes.length,
              violations: result.violations.map(({id, impact, nodes}) =>
                ({id, impact, nodes: nodes.map(({target, failureSummary}) => ({target, failureSummary}))})),
              incomplete: result.incomplete.map(({id, nodes}) => ({id, targets: nodes.map(n => n.target)}))};
        }""")
        surface = page.locator("html").get_attribute("data-glass")
        item = dict(theme=theme_name, screen=screen, locale=locale, surface=surface, **result)
        records.append(item)
        (output / "axe.json").write_text(json.dumps(records, indent=2), encoding="utf-8")
        page.screenshot(path=output / f"axe-{theme_name}-{surface}-{screen}-{locale}.png", animations="disabled")

    for mode in ("light", "dark"):
        if mode == "dark":
            button(page, "theme.toDark").click()
        collect(mode, "dashboard", "en")
        page.get_by_role("button", name="TR", exact=True).click()
        collect(mode, "dashboard", "tr")
        page.get_by_role("button", name="EN", exact=True).click()
        subscriptions(page)
        collect(mode, "list", "en")
        page.get_by_role("link", name="Alpha").click()
        collect(mode, "detail", "en")
        page.keyboard.press("Escape")
        page.keyboard.press("Control+k")
        collect(mode, "palette", "en")
        page.keyboard.press("Escape")
        page.get_by_role("button", name=label("action.add"), exact=False).first.click()
        collect(mode, "form", "en")
        page.keyboard.press("Escape")
        nav_button(page, "nav.dashboard").click()
        page.locator(".summary-btn").click()
        collect(mode, "yearly", "en")
        page.keyboard.press("Escape")
        button(page, "glass.label").click()
        collect(mode, "dashboard", "en")
        subscriptions(page)
        collect(mode, "list", "en")
        page.get_by_role("button", name=label("action.add"), exact=False).first.click()
        collect(mode, "form", "en")
        page.keyboard.press("Escape")
        nav_button(page, "nav.dashboard").click()
        button(page, "glass.label").click()
    assert not any(item["violations"] for item in records), "See axe.json for violation details"


def main(output, axe_path, commit):
    output.mkdir(parents=True, exist_ok=True)
    checks = [theme, glass, palette, detail, navigation, quick, summary, loading, list_csv,
              tour, period_chart_motion, undo, form_focus, browser_notification, contrast, lambda p, o: audit(p, o, axe_path)]
    only = os.environ.get("QA109_CASE")
    if only:
        checks = [check for check in checks if check.__name__ == only]
        assert checks, f"Unknown case {only}"
    results = []
    with tempfile.TemporaryDirectory(prefix="sts-pr109-db-") as temporary:
        with socket.socket() as listener:
            listener.bind(("127.0.0.1", 0))
            port = listener.getsockname()[1]
        url = f"http://127.0.0.1:{port}"
        environment = dict(os.environ, HOST="127.0.0.1", PORT=str(port), NODE_ENV="production",
                           AUTH_TEST_TOKENS="off", JWT_SECRET=secrets.token_hex(32),
                           DB_PATH=str(Path(temporary) / "test.sqlite"),
                           STATIC_DIR=str(ROOT / "src/frontend/dist"), SMTP_URL="",
                           REMINDER_INTERVAL_MINUTES="0")
        server = subprocess.Popen(["node", "--disable-warning=ExperimentalWarning", "dist/server.js"],
                                  cwd=ROOT / "src/backend", env=environment, stdout=subprocess.DEVNULL)
        try:
            wait_for_backend(url, server)
            with sync_playwright() as playwright:
                browser = playwright.chromium.launch(executable_path=os.environ["CHROME_PATH"])
                for check in checks:
                    name = "axe" if check.__name__ == "<lambda>" else check.__name__
                    context = browser.new_context(base_url=url, viewport={"width": 1366, "height": 844},
                                                  locale="en-US", color_scheme="light")
                    page = context.new_page()
                    if name == "axe":
                        page.emulate_media(reduced_motion="reduce")
                    page.set_default_timeout(TIMEOUT)
                    expect.set_options(timeout=TIMEOUT)
                    result = {"case": name, "commit": commit, "chrome": browser.version}
                    try:
                        page.goto("/")
                        account = create_account(page, f"qa-{name}@example.com")
                        if name not in {"quick", "tour"}:
                            seed(page, account["token"], "Zulu", 30, 9, "FITNESS")
                            seed(page, account["token"], "Alpha", 20, 3, "MUSIC")
                            if name == "browser_notification":
                                seed(page, account["token"], "QA Trial", 25, 9, "VIDEO",
                                     trialEndsAt=f"{date.today() + timedelta(days=1)}T00:00:00Z")
                            if name == "contrast":
                                seed(page, account["token"], "Nimbus", 12, 11, "CLOUD")
                                seed(page, account["token"], "Daily", 11, 14, "NEWS")
                            page.reload()
                            expect(page.get_by_test_id("total")).to_be_visible()
                        check(page, output)
                        result["status"] = "Pass"
                    except Exception as error:
                        result.update(status="Fail", detail=str(error).replace(url, "<loopback>"))
                    finally:
                        result["screenshot"] = f"{name}.png"
                        try:
                            page.screenshot(path=output / result["screenshot"], animations="disabled", timeout=4000)
                        except Exception:
                            result.pop("screenshot")
                        context.close()
                    results.append(result)
                    print(f"{name}: {result['status']} {result.get('detail', '')}", flush=True)
                    (output / "results.json").write_text(json.dumps(results, indent=2), encoding="utf-8")
                browser.close()
            if only:
                return all(result["status"] == "Pass" for result in results)
            smoke_env = dict(environment, E2E_URL=url, E2E_SHOTS=str(output / "smoke"))
            with (output / "smoke.log").open("w", encoding="utf-8") as log:
                smoke = subprocess.run([sys.executable, str(ROOT / "src/frontend/e2e/smoke_test.py")],
                                       env=smoke_env, stdout=log, stderr=subprocess.STDOUT, timeout=180)
            print(f"smoke exit={smoke.returncode}", flush=True)
        finally:
            server.terminate()
            server.wait(timeout=10)
    return smoke.returncode == 0 and all(result["status"] == "Pass" for result in results)


if __name__ == "__main__":
    raise SystemExit(0 if main(Path(sys.argv[1]), sys.argv[2], sys.argv[3]) else 1)
