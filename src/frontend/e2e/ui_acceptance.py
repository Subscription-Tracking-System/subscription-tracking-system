"""Run #4, #80 and #75 UI acceptance checks against a built source snapshot.

Arguments: snapshot root, implementation commit, evidence root. Requires Node,
Python Playwright and CHROME_PATH. The app uses only loopback and fresh SQLite.
"""

import base64
import json
import os
import secrets
import socket
import subprocess
import sys
import tempfile
from datetime import date, timedelta
from importlib.metadata import version
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from budget_boundaries import wait_for_backend
from targeted_regressions import create_account, matches


VIEWS = {"mobile": (390, 844), "tablet": (768, 1024), "desktop": (1366, 768)}
LONG_TEXT = {
    "en": "Please review and confirm all the details before submitting your subscription request.",
    "tr": "Abonelik sözleşmesinin bütün koşullarını okudum, anladım ve kabul ediyorum.",
}
UNBROKEN = "AbonelikTakipSistemi" * 10
TURKISH = "İ/ı, Ş/ş, Ğ/ğ · İstanbul ışık şeker yağmur"
UPPERCASE = "İ/I, Ş/Ş, Ğ/Ğ · İSTANBUL IŞIK ŞEKER YAĞMUR"
RENEWAL = (date.today() + timedelta(days=7)).isoformat()


def capture(locator, output, name):
    filename = f"{name}.png"
    locator.screenshot(path=output / filename, animations="disabled")
    return filename


def capture_viewport(page, output, name):
    if page.viewport_size is not None:
        return capture(page, output, name)
    # A real Chrome zoom changes CSS pixels without shrinking the browser surface.
    filename = f"{name}.png"
    session = page.context.new_cdp_session(page)
    try:
        screenshot = session.send("Page.captureScreenshot", {"format": "png", "fromSurface": True})
        (output / filename).write_bytes(base64.b64decode(screenshot["data"]))
    finally:
        session.detach()
    return filename


def setup(page, email, name=None):
    page.goto("/")
    account = create_account(page, email)
    if name is None:
        return
    response = page.request.post("/subscriptions", headers={
        "Authorization": f"Bearer {account['token']}",
    }, data={
        "name": name, "price": 25, "currency": "TRY", "billingCycle": "MONTHLY",
        "renewalDate": f"{RENEWAL}T00:00:00Z",
    })
    assert response.status == 201
    page.reload()
    expect(page.get_by_role("button", name="Sign out")).to_be_visible()


def geometry(element, selector, siblings):
    return element.evaluate("""(root, { selector, siblings }) => {
      const tolerance = 1;
      const initialScroll = root.scrollTop;
      const scrollsVertically = root.scrollHeight > root.clientHeight &&
        ["auto", "scroll"].includes(getComputedStyle(root).overflowY);
      const outside = (inner, outer) =>
        inner.left < outer.left - tolerance || inner.right > outer.right + tolerance ||
        inner.top < outer.top - tolerance || inner.bottom > outer.bottom + tolerance;
      const overlaps = (a, b) =>
        Math.min(a.right, b.right) - Math.max(a.left, b.left) > tolerance &&
        Math.min(a.bottom, b.bottom) - Math.max(a.top, b.top) > tolerance;
      const elements = [...root.querySelectorAll(selector)];
      const text = elements.map(element => {
        // In a scrollable modal a control must be fully readable once reached.
        if (scrollsVertically) element.scrollIntoView({ block: "nearest", inline: "nearest", behavior: "instant" });
        const box = root.getBoundingClientRect();
        const bounds = element.getBoundingClientRect();
        const range = document.createRange();
        range.selectNodeContents(element);
        const lines = [...range.getClientRects()].filter(rect => rect.width && rect.height);
        return {
          text: element.innerText, lines: lines.length,
          overflowWrap: getComputedStyle(element).overflowWrap,
          clipped: lines.some(line => outside(line, bounds)),
          outsideContainer: outside(bounds, box),
          containerScrollTop: root.scrollTop,
        };
      });
      root.scrollTop = initialScroll;
      const box = root.getBoundingClientRect();
      const items = [...root.querySelectorAll(siblings)].map(element => element.getBoundingClientRect());
      const horizontalOverflow = Math.max(0, document.documentElement.scrollWidth - document.documentElement.clientWidth);
      return {
        horizontalOverflow,
        containerOverflow: Math.max(0, root.scrollWidth - root.clientWidth),
        outsideViewport: box.left < -tolerance || box.right > document.documentElement.clientWidth + tolerance,
        overlap: items.some((a, index) => items.slice(index + 1).some(b => overlaps(a, b))),
        scrollsVertically, text,
      };
    }""", {"selector": selector, "siblings": siblings})


def record_geometry(record, name, observed):
    record[name] = observed
    failures = []
    for key in ("horizontalOverflow", "containerOverflow"):
        if observed[key] > 1:
            failures.append(f"{name}.{key}: {observed[key]} px")
    for key in ("outsideViewport", "overlap"):
        if observed[key]:
            failures.append(f"{name}.{key}")
    for item in observed["text"]:
        if not item["lines"] or item["clipped"] or item["outsideContainer"]:
            failures.append(f"{name}: text clipping or overflow: {item['text']}")
    record["failures"].extend(failures)


def layout_case(page, output, slug, language, record, mode="long"):
    if language == "tr":
        page.get_by_role("button", name="TR", exact=True).click()
    page.get_by_role("navigation").get_by_text(
        "Abonelikler" if language == "tr" else "Subscriptions", exact=True,
    ).click()
    card = page.locator("article.sub").first
    expect(card).to_be_visible()
    name = card.locator(".sub-name")
    button = card.locator(".sub-actions button").first
    if mode == "uppercase":
        record["documentLanguage"] = page.locator("html").get_attribute("lang")
        if record["documentLanguage"] != "tr":
            record["failures"].append("Document language is not Turkish")
        for target in (name, button):
            target.evaluate("(element, text) => { element.textContent = text; }", TURKISH)
            if target.inner_text() != TURKISH:
                record["failures"].append("Turkish sample differs before CSS transform")
            target.evaluate("(element) => { element.style.textTransform = 'uppercase'; }")
    elif mode == "unbroken":
        for target in (name, button):
            target.evaluate("(element, text) => { element.textContent = text; }", UNBROKEN)
    else:
        expect(name).to_have_text(LONG_TEXT[language])
        button.evaluate("(element, text) => { element.textContent = text; }", LONG_TEXT[language])

    metric = geometry(card, ".sub-name, .sub-meta, .sub-price strong, .sub-actions button", ".sub-actions button")
    record_geometry(record, "card", metric)
    if mode == "uppercase":
        record["transformedText"] = [name.inner_text(), button.inner_text()]
        if record["transformedText"] != [UPPERCASE, UPPERCASE]:
            record["failures"].append("CSS uppercase output differs from the Turkish expected text")
    if mode == "unbroken":
        for item in metric["text"]:
            if item["text"] == UNBROKEN and (item["overflowWrap"] != "anywhere" or item["lines"] < 2):
                record["failures"].append("The unbroken text did not reflow with overflow-wrap:anywhere")
    if page.viewport_size is None:
        card.scroll_into_view_if_needed()
        record["cardScreenshot"] = capture_viewport(page, output, f"{slug}-card")
    else:
        page.evaluate("window.scrollTo(0, 0)")
        record["cardScreenshot"] = f"{slug}-card.png"
        page.screenshot(path=output / record["cardScreenshot"], full_page=True, animations="disabled")

    if mode == "long":
        button.click()
        form = page.get_by_role("dialog")
        expect(form).to_be_visible()
        real_label = "Sonraki yenileme tarihi" if language == "tr" else "Next renewal date"
        expect(form.locator('label[for="f-date"]')).to_have_text(real_label)
        # Stress the actual label and action controls with a longer localized string.
        date_label = form.locator('label[for="f-date"]')
        date_label.evaluate("(element, text) => { element.textContent = text; }", LONG_TEXT[language])
        save = form.get_by_role("button", name="Kaydet" if language == "tr" else "Save", exact=True)
        expect(save).to_be_visible()
        record_geometry(record, "form", geometry(
            form, ".form-grid label, .modal-actions button", ".form-grid .input, .modal-actions button",
        ))
        date_label.scroll_into_view_if_needed()
        record["formScreenshot"] = capture_viewport(page, output, f"{slug}-form")
        save.click(trial=True)
        record["saveReachable"] = True
        if record["form"]["scrollsVertically"]:
            record["actionsScreenshot"] = capture_viewport(page, output, f"{slug}-form-actions")


def layout(browser, playwright, url, temporary, chrome_path, output, evidence):
    cases = evidence["cases"] = []
    for device, (width, height) in VIEWS.items():
        for language, mode in (("en", "long"), ("tr", "long"), ("tr", "uppercase"), ("tr", "unbroken")):
            slug = f"{device}-{language}-{mode}"
            page = browser.new_page(base_url=url, locale="en-US", viewport={"width": width, "height": height})
            record = {"case": slug, "viewport": [width, height], "language": language, "failures": []}
            cases.append(record)
            try:
                setup(page, f"qa-{slug}@example.com", LONG_TEXT[language])
                layout_case(page, output, slug, language, record, mode)
            except Exception as error:
                record["failures"].append(str(error).replace(url, "<loopback>"))
                record["failureScreenshot"] = capture(page, output, f"{slug}-failure")
            finally:
                page.close()

    # Use Chrome's real browser zoom, with default browser viewport emulation disabled.
    context = playwright.chromium.launch_persistent_context(
        temporary / "zoom-profile", executable_path=chrome_path, no_viewport=True,
        base_url=url, locale="en-US", args=["--window-size=800,1000"],
    )
    try:
        settings = context.new_page()
        settings.goto("chrome://settings/appearance")
        for language in ("en", "tr"):
            slug = f"zoom-200-{language}"
            record = {"case": slug, "language": language, "failures": []}
            cases.append(record)
            page = context.new_page()
            try:
                settings.evaluate("chrome.settingsPrivate.setDefaultZoom(1)")
                page.goto("/")
                # The persistent profile keeps session data between the two pages.
                if language == "tr":
                    page.get_by_role("button", name="Sign out").click()
                setup(page, f"qa-{slug}@example.com", LONG_TEXT[language])
                viewport = "() => ({width: innerWidth, height: innerHeight, dpr: devicePixelRatio, visualScale: visualViewport.scale})"
                record["at100"] = page.evaluate(viewport)
                settings.evaluate("chrome.settingsPrivate.setDefaultZoom(2)")
                page.wait_for_function("baseline => Math.abs(devicePixelRatio / baseline - 2) < 0.01", arg=record["at100"]["dpr"])
                record["at200"] = page.evaluate(viewport)
                assert record["at200"]["visualScale"] == 1
                assert abs(record["at200"]["width"] * 2 - record["at100"]["width"]) <= 2
                page.bring_to_front()
                layout_case(page, output, slug, language, record)
            except Exception as error:
                record["failures"].append(str(error).replace(url, "<loopback>"))
                record["failureScreenshot"] = capture(page, output, f"{slug}-failure")
            finally:
                page.close()
    finally:
        context.close()
    for case in cases:
        case["result"] = "fail" if case["failures"] else "pass"
    return all(case["result"] == "pass" for case in cases)


def badge_ratio(foreground, background):
    def luminance(color):
        values = [int(value.strip()) / 255 for value in color.removeprefix("rgb(").removesuffix(")").split(",")]
        linear = [x / 12.92 if x <= 0.04045 else ((x + 0.055) / 1.055) ** 2.4 for x in values]
        return sum(weight * x for weight, x in zip((0.2126, 0.7152, 0.0722), linear))

    dark, light = sorted(map(luminance, (foreground, background)))
    return (light + 0.05) / (dark + 0.05)


def catalog(page, output, evidence):
    setup(page, "qa-ui-catalog@example.com")
    writes = []
    page.on("request", lambda request: writes.append(request.post_data_json)
            if request.method == "POST" and request.url.endswith("/subscriptions") else None)
    page.get_by_role("button", name="Add subscription", exact=True).click()
    dialog = page.get_by_role("dialog")
    search = dialog.get_by_role("searchbox")
    search.fill("no-such-catalog-service")
    expect(dialog.locator(".svc")).to_have_count(0)
    evidence["badges"] = []
    for query, name, initials, expected_color in [
        ("netFLIX", "Netflix", "N", "rgb(229, 9, 20)"),
        ("Microsoft", "Microsoft 365", "M3", "rgb(216, 59, 1)"),
    ]:
        search.fill(query)
        expect(dialog.locator(".svc")).to_have_count(1)
        badge = dialog.get_by_role("button", name=name, exact=True).locator(".svc-logo")
        expect(badge).to_be_visible()
        expect(badge).to_have_text(initials)
        colors = badge.evaluate("(badge) => { const s = getComputedStyle(badge); return [s.color, s.backgroundColor]; }")
        ratio = badge_ratio(*colors)
        evidence["badges"].append({"query": query, "name": name, "initials": initials,
                                   "color": colors[0], "background": colors[1], "contrast": round(ratio, 3)})
        assert colors[1] == expected_color and ratio >= 4.5
        evidence["badges"][-1]["screenshot"] = capture(badge.locator(".."), output, f"badge-{query.lower()}")
    choice = dialog.get_by_role("button", name="Microsoft 365", exact=True)
    choice.click()
    expect(choice).to_have_attribute("aria-pressed", "true")
    fields = {"name": "Microsoft 365", "category": "SOFTWARE", "currency": "TRY", "cycle": "YEARLY",
              "price": "", "date": ""}
    evidence["afterSelection"] = {}
    for key, value in fields.items():
        field = dialog.locator(f"#f-{key}")
        expect(field).to_have_value(value)
        evidence["afterSelection"][key] = field.input_value()
    assert writes == []
    evidence["postsBeforeSave"] = len(writes)
    evidence["prefillScreenshot"] = capture(dialog, output, "catalog-prefill")
    dialog.locator("#f-price").fill("25.50")
    dialog.locator("#f-date").fill(RENEWAL)
    assert writes == []
    with page.expect_response(lambda response: matches(response, "/subscriptions", "POST")) as request:
        dialog.get_by_role("button", name="Save", exact=True).click()
    response = request.value
    assert response.status == 201 and len(writes) == 1
    expect(dialog).to_have_count(0)
    page.get_by_role("navigation").get_by_text("Subscriptions", exact=True).click()
    row = page.locator("article.sub").get_by_text("Microsoft 365", exact=True)
    expect(row).to_be_visible()
    evidence["saved"] = {"httpStatus": 201, "request": writes[0], "visibleAfterSave": True,
                         "screenshot": capture(row.locator("xpath=ancestor::article"), output, "catalog-saved")}
    assert writes[0] == {
        "name": "Microsoft 365", "category": "SOFTWARE", "currency": "TRY", "billingCycle": "YEARLY",
        "price": 25.5, "renewalDate": f"{RENEWAL}T00:00:00Z",
    }
    return True


def forecast(page, output, evidence):
    setup(page, "qa-ui-forecast@example.com", "QA forecast subscription")
    with page.expect_response(lambda response: matches(response, "/dashboard/forecast", "GET") and response.ok) as reply:
        page.reload()
    keys = [month["month"] for month in reply.value.json()["months"]]
    assert len(keys) == 12
    year, month = map(int, keys[0].split("-"))
    expected_keys = [f"{(year * 12 + month - 1 + i) // 12}-{(month - 1 + i) % 12 + 1:02d}" for i in range(12)]
    assert keys == expected_keys
    evidence["apiMonthKeys"] = keys
    evidence["locales"] = []
    for lang, locale, title, period, hint in [
        ("EN", "en-US", "12-month forecast", "Period: {} – {}, the current month included.",
         "Each subscription is counted from its next payment date. A monthly plan whose next payment falls next month is counted 11 times in this period; yearly plans appear in full in their renewal month. Estimates, not bank transactions."),
        ("TR", "tr-TR", "12 aylık harcama tahmini", "Dönem: {} – {}, içinde bulunulan ay dahil.",
         "Her abonelik bir sonraki ödeme tarihinden itibaren sayılır. Bir sonraki ödemesi gelecek ayda olan aylık plan bu dönemde 11 kez sayılır; yıllık planlar yenilendikleri ayda tam tutarla görünür. Tahmindir, banka işlemi değildir."),
    ]:
        page.get_by_role("button", name=lang, exact=True).click()
        chart = page.get_by_role("article", name=title, exact=True)
        labels, short_labels = page.evaluate("""([keys, locale]) => {
          const dates = keys.map(key => new Date(key + "-01T00:00:00Z"));
          return [{ month: "long", year: "numeric" }, { month: "short" }].map(options => {
            const format = new Intl.DateTimeFormat(locale, { ...options, timeZone: "UTC" });
            return dates.map(date => format.format(date));
          });
        }""", [keys, locale])
        period_label = chart.get_by_test_id("forecast-period")
        expect(period_label).to_have_text(period.format(labels[0], labels[-1]))
        expect(chart.get_by_text(hint, exact=True)).to_be_visible()
        bars = chart.locator(".bar-col")
        expect(bars).to_have_count(12)
        bar_months = bars.evaluate_all("(bars) => bars.map(bar => bar.title.split(':')[0])")
        visible_months = chart.locator(".bar-label").all_text_contents()
        table_months = chart.locator("tbody td:first-child").all_text_contents()
        assert bar_months == table_months == labels
        assert visible_months == short_labels
        evidence["locales"].append({"locale": locale, "periodLabel": period_label.inner_text(),
                                    "hint": hint, "barMonths": bar_months, "visibleBarLabels": visible_months,
                                    "tableMonths": table_months,
                                    "screenshot": capture(chart, output, f"forecast-{lang.lower()}")})
    return True


def run(snapshot, commit, root):
    chrome_path = os.environ["CHROME_PATH"]
    with tempfile.TemporaryDirectory(prefix="sts-ui-acceptance-") as folder:
        temporary = Path(folder)
        with socket.socket() as listener:
            listener.bind(("127.0.0.1", 0))
            port = listener.getsockname()[1]
        url = f"http://127.0.0.1:{port}"
        env = {
            **os.environ, "HOST": "127.0.0.1", "PORT": str(port), "NODE_ENV": "production",
            "AUTH_TEST_TOKENS": "off", "JWT_SECRET": secrets.token_hex(32),
            "DB_PATH": str(temporary / "qa.sqlite"), "STATIC_DIR": str(snapshot / "src/frontend/dist"),
            "SMTP_URL": "", "REMINDER_INTERVAL_MINUTES": "0",
        }
        with (temporary / "server.log").open("w", encoding="utf-8") as log:
            server = subprocess.Popen(["node", "dist/server.js"], cwd=snapshot / "src/backend",
                                      env=env, stdout=log, stderr=subprocess.STDOUT)
            try:
                wait_for_backend(url, server)
                with sync_playwright() as playwright:
                    browser = playwright.chromium.launch(executable_path=chrome_path)
                    failed = False
                    for issue, folder, check in ((4, "US-04-layout", layout), (80, "FE-CATADD-02", catalog),
                                                  (75, "FE-FOR-03", forecast)):
                        output = root / folder
                        output.mkdir(parents=True, exist_ok=True)
                        evidence = {"issue": issue, "implementationCommit": commit, "chrome": browser.version,
                                    "playwright": version("playwright"), "environment": "Loopback with temporary SQLite"}
                        page = browser.new_page(base_url=url, locale="en-US", viewport={"width": 1366, "height": 768})
                        try:
                            passed = check(browser, playwright, url, temporary, chrome_path, output, evidence) if issue == 4 else check(page, output, evidence)
                        except Exception as error:
                            passed = False
                            evidence["error"] = str(error).replace(url, "<loopback>")
                            evidence["failureScreenshot"] = capture(page, output, "failure")
                        finally:
                            page.close()
                        failed |= not passed
                        evidence["result"] = "pass" if passed else "fail"
                        (output / "browser-results.json").write_text(
                            json.dumps(evidence, ensure_ascii=False, indent=2) + "\n", encoding="utf-8",
                        )
                        print(f"#{issue}: {evidence['result']}", flush=True)
                    browser.close()
                    return not failed
            finally:
                server.terminate()
                server.wait(timeout=10)


if __name__ == "__main__":
    raise SystemExit(0 if run(Path(sys.argv[1]).resolve(), sys.argv[2], Path(sys.argv[3]).resolve()) else 1)
