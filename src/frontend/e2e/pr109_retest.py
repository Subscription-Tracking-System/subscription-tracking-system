"""Retest #102, #110 and #111 with installed Chrome and an isolated SQLite fixture.

Run from a built worktree: python src/frontend/e2e/pr109_retest.py OUTPUT
PRIOR_EVIDENCE_ROOT AXE_MIN_JS. PRIOR_EVIDENCE_ROOT may be this checkout.
Set CHROME_PATH and put Node on PATH. QA_RETEST_ONLY selects a single case.
"""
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

import pr109_acceptance as prior_tools

from budget_boundaries import wait_for_backend
from pr106_acceptance import trial as original_trial
from targeted_regressions import create_account, matches

ROOT = Path(__file__).resolve().parents[3]
NAV = ("dashboard", "subscriptions", "calendar", "simulator")
TEXT = {lang: json.loads((ROOT / f"src/frontend/src/i18n/{lang}.json").read_text(encoding="utf-8"))
        for lang in ("en", "tr")}


def write(path, data):
    path.write_text(json.dumps(data, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")


def button(page, lang, key):
    return page.get_by_role("button", name=TEXT[lang][key], exact=True)


def navigate(page, lang, name):
    page.get_by_role("navigation").get_by_role("button", name=TEXT[lang][f"nav.{name}"], exact=True).click()


def seed(page, headers, name, category="MUSIC", price=80, currency="TRY", days=7, trial=False):
    today = date.today()
    body = dict(name=name, price=price, currency=currency, billingCycle="MONTHLY", category=category,
                renewalDate=f"{today + timedelta(days=days)}T00:00:00Z")
    if trial:
        body["trialEndsAt"] = f"{today + timedelta(days=3)}T00:00:00Z"
    response = page.request.post("/subscriptions", headers=headers, data=body)
    assert response.status == 201, response.status
    return response.json()


def cancel(page, headers, lang, channel, output):
    sub = seed(page, headers, f"QA {lang} {channel}", price=12.34, currency="EUR", trial=channel != "paid")
    page.reload()
    button_language = page.get_by_role("button", name=lang.upper(), exact=True)
    button_language.click()
    navigate(page, lang, "subscriptions")
    row = page.get_by_test_id(f"sub-{sub['id']}")
    route = f"/subscriptions/{sub['id']}"
    quote = page.request.get("/dashboard/forecast?baseCurrency=EUR&months=12", headers=headers).json()
    next_charge = next(p for m in quote["months"] for p in m["payments"] if p["subscriptionId"] == sub["id"])
    assert next_charge["amount"] == 12.34 and next_charge["date"] == sub["renewalDate"][:10]
    direct = None
    if channel == "detail":
        row.get_by_role("link", name=sub["name"]).click()
        panel = page.get_by_test_id("detail")
        direct = panel.get_by_role("button", name=TEXT[lang]["action.markCancelled"], exact=True).count() == 1
        page.screenshot(path=output / f"102-{lang}-detail-actions.png", animations="disabled")
        actions = panel.locator(".sheet-actions button").all_text_contents()
        if direct:
            action = button(panel, lang, "action.markCancelled")
        else:
            button(panel, lang, "action.edit").click()
            page.get_by_role("dialog").filter(has=page.locator("#f-status")).locator("#f-status").select_option("CANCELLED")
            action = button(page.get_by_role("dialog").filter(has=page.locator("#f-status")), lang, "action.save")
    else:
        action = button(row, lang, "action.markCancelled")

    with page.expect_response(lambda r: matches(r, route, "PATCH")) as reply:
        action.click()
    assert reply.value.ok and reply.value.json()["status"] == "CANCELLED"
    toast = page.locator(".toast[role=status]")
    expect(toast).to_be_visible()
    message = toast.inner_text()
    undo = button(page.locator(".toast-box"), lang, "toast.undo")
    amount = "€12.34" if lang == "en" else "€12,34"
    expected = TEXT[lang]["simulator.trialAvoided"].format(name=sub["name"], amount=amount)
    shown = expected in message
    undo_outside = undo.count() == 1 and toast.get_by_role("button").count() == 0
    page.screenshot(path=output / f"102-{lang}-{channel}.png", animations="disabled")
    restored = None
    if undo_outside:
        with page.expect_response(lambda r: matches(r, route, "PATCH")) as reply:
            undo.click()
        restored = reply.value.json()["status"]
        assert reply.value.ok and restored == page.request.get(route, headers=headers).json()["status"]
        page.screenshot(path=output / f"102-{lang}-{channel}-undo.png", animations="disabled")

    return dict(language=lang, path=channel, directDetailCancel=direct,
                detailActions=actions if channel == "detail" else None, status="CANCELLED",
                expectedOriginalCurrency=sub["currency"], nextCharge=next_charge["amount"],
                expectedMessage=expected if channel != "paid" else None, statusMessage=message,
                avoidedMessageShown=shown, undoOutsideStatus=undo_outside, restoredStatus=restored,
                result="Pass" if (shown == (channel != "paid") and undo_outside and restored == "ACTIVE"
                                  and direct is not False) else "Fail")


def navigation(page, output):
    results = []
    prior = json.loads((PRIOR / "chrome/navigation-accessible-names.json").read_text(encoding="utf-8"))
    cdp = page.context.new_cdp_session(page)
    for lang in ("en", "tr"):
        page.get_by_role("button", name=lang.upper(), exact=True).click()
        for width in (1366, 768, 390):
            page.set_viewport_size({"width": width, "height": 844})
            nav = page.get_by_role("navigation")
            expected = [TEXT[lang][f"nav.{key}"] for key in NAV]
            ax = cdp.send("Accessibility.getFullAXTree")["nodes"]
            nav_node = next(n for n in ax if n.get("role", {}).get("value") == "navigation")
            by_id = {n["nodeId"]: n for n in ax}
            def descendants(node):
                for child in node.get("childIds", []):
                    yield by_id[child]
                    yield from descendants(by_id[child])
            actual = [n["name"]["value"] for n in descendants(nav_node) if n.get("role", {}).get("value") == "button"]
            assert actual == expected, actual
            first = nav.get_by_role("button", name=expected[0], exact=True)
            first.focus()
            keyboard = []
            for i, label in enumerate(expected):
                target = nav.get_by_role("button", name=label, exact=True)
                expect(target).to_be_focused()
                page.keyboard.press("Space" if i == 2 else "Enter")
                expect(target).to_have_attribute("aria-current", "page")
                keyboard.append({"name": label, "heading": page.locator("h1").inner_text()})
                if i < 3:
                    page.keyboard.press("Tab")
            assert len({x["heading"] for x in keyboard}) == 4
            page.keyboard.press("Shift+Tab")
            expect(nav.get_by_role("button", name=expected[2], exact=True)).to_be_focused()
            page.screenshot(path=output / f"110-{lang}-{width}.png", animations="disabled")
            results.append(dict(lang=lang, width=width, expected=expected, chromeNames=actual, keyboard=keyboard,
                                priorEnglishSnapshot=prior.get(str(width)), ariaSnapshot=nav.aria_snapshot()))
    return results


def contrast(page, output, prior_tools, expanded):
    prior = json.loads((PRIOR / "chrome/contrast.json").read_text(encoding="utf-8"))
    baseline = {(r["theme"], r["surface"], r["target"]): r["ratio"] for r in prior}
    samples = []
    page.emulate_media(reduced_motion="reduce")
    navigate(page, "en", "subscriptions")
    for theme in ("light", "dark"):
        if theme == "dark":
            prior_tools.button(page, "theme.toDark").click()
        expect(page.locator("html")).to_have_attribute("data-theme", theme)
        for surface in ("glass", "solid"):
            if page.locator("html").get_attribute("data-glass") != surface:
                prior_tools.button(page, "glass.label").click()
            expect(page.locator("html")).to_have_attribute("data-glass", surface)
            categories = ("MUSIC", "FITNESS", "CLOUD", "NEWS")
            if expanded:
                categories += ("VIDEO", "GAMING", "SOFTWARE", "EDUCATION", "OTHER")
            for category in categories:
                locator = page.locator(".cat-text").filter(has_text=TEXT["en"][f"category.{category}"])
                locator.scroll_into_view_if_needed()
                target = locator.inner_text()
                ratio = prior_tools.contrast_ratio(page, locator)["ratio"]
                samples.append(dict(theme=theme, surface=surface, target=target, ratio=ratio,
                                    previous=baseline.get((theme, surface, target)), passAA=ratio >= 4.5))
                if category in ("CLOUD", "NEWS"):
                    page.screenshot(path=output / f"111-{theme}-{surface}-{category.lower()}.png", animations="disabled")
    return samples


def main(output, previous_delivery, axe_path):
    global PRIOR
    output.mkdir(parents=True, exist_ok=True)
    PRIOR = previous_delivery / "docs/sprint-3/evidence/frontend-qa/PR109"
    only = os.environ.get("QA_RETEST_ONLY")
    result = {"commit": subprocess.check_output(["git", "-C", str(ROOT), "rev-parse", "HEAD"], text=True).strip()}
    existing = output / "browser-results.json"
    if only and existing.exists():
        result.update(json.loads(existing.read_text(encoding="utf-8")))
    with tempfile.TemporaryDirectory(prefix="sts-frontend-retest-") as data:
        with socket.socket() as sock:
            sock.bind(("127.0.0.1", 0))
            port = sock.getsockname()[1]
        url = f"http://127.0.0.1:{port}"
        env = dict(os.environ, HOST="127.0.0.1", PORT=str(port), AUTH_TEST_TOKENS="off",
                   SMTP_URL="", REMINDER_INTERVAL_MINUTES="0", JWT_SECRET=secrets.token_hex(32),
                   DB_PATH=str(Path(data) / "qa.sqlite"), STATIC_DIR=str(ROOT / "src/frontend/dist"))
        with subprocess.Popen(["node", "--disable-warning=ExperimentalWarning", "dist/server.js"],
                              cwd=ROOT / "src/backend", env=env, stdout=subprocess.DEVNULL) as server:
            try:
                wait_for_backend(url, server)
                with sync_playwright() as pw:
                    browser = pw.chromium.launch(executable_path=os.environ["CHROME_PATH"])
                    result["chrome"] = browser.version
                    expect.set_options(timeout=5000)

                    def run_case(key, callback, login=True):
                        if only and only != key:
                            return
                        context = browser.new_context(base_url=url, viewport={"width": 1366, "height": 844},
                                                      locale="en-US", color_scheme="light", reduced_motion="reduce")
                        page = context.new_page()
                        page.set_default_timeout(5500)
                        try:
                            page.goto("/")
                            headers = {}
                            if login:
                                account = create_account(page, f"qa-{key}@example.invalid")
                                headers = {"Authorization": f"Bearer {account['token']}", "Accept-Language": "en-US"}
                            result[key] = callback(page, headers)
                        except Exception as error:
                            result[key] = {"error": str(error).replace(url, "<loopback>")}
                            page.screenshot(path=output / f"{key}-exception.png", animations="disabled")
                        finally:
                            print(key, result[key] if isinstance(result[key], dict) and "error" in result[key] else "recorded", flush=True)
                            write(output / "browser-results.json", result)
                            context.close()

                    for lang in ("en", "tr"):
                        for channel in ("list", "detail", "paid"):
                            run_case(f"102-{lang}-{channel}", lambda p, h: cancel(p, h, lang, channel, output))
                    def simulator(page, _):
                        data = {}
                        original_trial(page, output, data)
                        return {key: data[key] for key in ("paidOnly", "trialOnly", "mixed")}
                    run_case("102-simulator", simulator, login=False)
                    run_case("110", lambda p, _: navigation(p, output))

                    def categories(page, headers, axe=False, expanded=True):
                        fixtures = [("Zulu", "FITNESS", 30, 9), ("Alpha", "MUSIC", 20, 3),
                                    ("Nimbus", "CLOUD", 12, 11), ("Daily", "NEWS", 11, 14)]
                        if not axe and expanded:
                            fixtures += [(c.title(), c, 12, 9) for c in ("VIDEO", "GAMING", "SOFTWARE", "EDUCATION", "OTHER")]
                        for name, category, price, days in fixtures:
                            seed(page, headers, name, category=category, price=price, days=days)
                        page.reload()
                        expect(page.get_by_test_id("total")).to_be_visible()
                        if axe:
                            prior_tools.nav_button = lambda p, key: button(p.get_by_role("navigation"), "en", key)
                            audit_output = output / "axe"
                            audit_output.mkdir(exist_ok=True)
                            try:
                                prior_tools.audit(page, audit_output, str(axe_path))
                            except AssertionError:
                                if not (audit_output / "axe.json").exists():
                                    raise
                            records = json.loads((audit_output / "axe.json").read_text(encoding="utf-8"))
                            return {"scans": len(records), "violations": sum(len(r["violations"]) for r in records),
                                    "incomplete": sum(len(r["incomplete"]) for r in records)}
                        return contrast(page, output if expanded else baseline_output, prior_tools, expanded)

                    run_case("111", categories)
                    baseline_output = output / "contrast-comparable"
                    baseline_output.mkdir(exist_ok=True)
                    run_case("111-comparable", lambda p, h: categories(p, h, expanded=False))
                    run_case("axe", lambda p, h: categories(p, h, axe=True))
                    browser.close()
                if only:
                    return result
                smoke_dir = output / "smoke"
                smoke_dir.mkdir(exist_ok=True)
                with (smoke_dir / "smoke.log").open("w", encoding="utf-8") as log:
                    smoke = subprocess.run([sys.executable, str(ROOT / "src/frontend/e2e/smoke_test.py")],
                                           env=dict(os.environ, E2E_URL=url + "/", E2E_SHOTS=str(smoke_dir),
                                                    PYTHONIOENCODING="utf-8"), stdout=log, stderr=subprocess.STDOUT)
                result["smokeExit"] = smoke.returncode
                write(output / "browser-results.json", result)
            finally:
                server.terminate()


    return result


def passed(results, only=None):
    def case_passed(key, value):
        if key.startswith("102-") and key != "102-simulator":
            return value.get("result") == "Pass"
        if key == "102-simulator":
            return {"paidOnly", "trialOnly", "mixed"} <= value.keys()
        if key == "110":
            return isinstance(value, list) and len(value) == 6
        if key in ("111", "111-comparable"):
            count = 36 if key == "111" else 16
            return isinstance(value, list) and len(value) == count and all(item["passAA"] for item in value)
        if key == "axe":
            return value.get("scans") == 20 and value.get("violations") == 0
        return key == "smokeExit" and value == 0

    expected = [f"102-{lang}-{path}" for lang in ("en", "tr") for path in ("list", "detail", "paid")]
    expected += ["102-simulator", "110", "111", "111-comparable", "axe", "smokeExit"]
    return all(key in results and case_passed(key, results[key]) for key in ([only] if only else expected))


if __name__ == "__main__":
    results = main(*(Path(arg).resolve() for arg in sys.argv[1:]))
    sys.exit(0 if passed(results, os.environ.get("QA_RETEST_ONLY")) else 1)
