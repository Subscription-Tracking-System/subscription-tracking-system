"""Verify PR #106 in a built QA worktree against loopback and temporary SQLite.

Arguments: built worktree root, evidence root. Requires Node, Playwright, and
CHROME_PATH. An acceptance failure is recorded and makes the runner exit 1.
"""

import json
import math
import os
import secrets
import socket
import subprocess
import sys
import tempfile
from datetime import date, timedelta
from pathlib import Path

from playwright.sync_api import expect, sync_playwright

from budget_boundaries import CASES, wait_for_backend
from targeted_regressions import create_account, matches
from ui_acceptance import capture


QA_COMMIT = "e80a1076ac2dba1e70216b7ae8744d6366d60341"
IMPLEMENTATION = "b101217f1f0b0308bebb7e010cec59f4ae823859"
RENEWAL = (date.today() + timedelta(days=7)).isoformat()
TRIAL_END = (date.today() + timedelta(days=5)).isoformat()


def account(page, name):
    page.goto("/")
    result = create_account(page, f"qa-pr106-{name}@example.com")
    return {"Authorization": f"Bearer {result['token']}"}


def subscription(page, headers, name, price, **fields):
    body = {"name": name, "price": price, "currency": "TRY", "billingCycle": "MONTHLY",
            "renewalDate": f"{RENEWAL}T00:00:00Z", **fields}
    reply = page.request.post("/subscriptions", headers=headers, data=body)
    assert reply.status == 201
    return reply.json()


def navigate(page, label):
    page.get_by_role("navigation").get_by_role("button", name=label, exact=True).click()


def trial(page, output, evidence):
    headers = account(page, "trial")
    trial_sub = subscription(page, headers, "QA Apple Music", 80, category="MUSIC",
                             trialEndsAt=f"{TRIAL_END}T00:00:00Z")
    paid = subscription(page, headers, "QA Spotify", 100, category="MUSIC")
    page.reload()
    navigate(page, "Simulator")
    trial_label = page.locator("label.switch").filter(has=page.get_by_role("switch", name=trial_sub["name"]))
    paid_label = page.locator("label.switch").filter(has=page.get_by_role("switch", name=paid["name"]))
    avoided = page.get_by_test_id("sim-avoided")
    saving = page.get_by_test_id("sim-month")
    paid_label.click()
    expect(saving).to_have_text("TRY 100.00")
    expect(avoided).to_have_count(0)
    evidence["paidOnly"] = {"saving": saving.inner_text(), "avoidedMessageAbsent": True}
    paid_label.click()
    trial_label.click()
    en = "QA Apple Music: You avoided a future charge of TRY 80.00 by canceling your free trial."
    tr = "QA Apple Music: Ücretsiz denemenizi iptal ederek ₺80,00 tutarındaki gelecek bir ödemeden kaçındınız."
    expect(avoided).to_have_text(en)
    expect(saving).to_have_count(0)
    evidence["trialOnly"] = {"nextCharge": trial_sub["price"], "currency": trial_sub["currency"],
                             "en": avoided.inner_text(), "savingRowAbsent": True,
                             "screenshot": capture(page, output, "simulator-en")}
    page.get_by_role("button", name="TR", exact=True).click()
    expect(avoided).to_have_text(tr)
    expect(saving).to_have_count(0)
    evidence["trialOnly"]["tr"] = avoided.inner_text()
    evidence["trialOnly"]["screenshotTR"] = capture(page, output, "simulator-tr")
    def simulation_with(response, ids):
        return matches(response, "/dashboard/simulation", "POST") and set(response.request.post_data_json["excludeIds"]) == ids

    with page.expect_response(lambda response: simulation_with(response, {paid["id"]})) as paid_quote, \
         page.expect_response(lambda response: simulation_with(response, {paid["id"], trial_sub["id"]})) as full_quote:
        paid_label.click()
    expect(saving).to_have_text("₺100,00")
    expect(avoided).to_have_text(tr)
    records = page.request.get("/subscriptions", headers=headers)
    assert records.ok
    assert {item["id"]: item["status"] for item in records.json()} == {
        trial_sub["id"]: "ACTIVE", paid["id"]: "ACTIVE",
    }
    paid_api = paid_quote.value.json()["monthlySaving"]
    full_api = full_quote.value.json()["monthlySaving"]
    assert paid_api == 100 and full_api == 180
    evidence["mixed"] = {"displayedSavingTR": saving.inner_text(), "paidOnlyApiSaving": paid_api,
                         "fullScenarioApiDifference": full_api, "bothRecordsStillActive": True,
                         "screenshot": capture(page, output, "simulator-mixed")}

    # The issue and SRS specify cancellation. Exercise the actual action as
    # well, using the same disposable account and a trial that has not ended.
    evidence["actualCancellation"] = []
    for language, labels in {
        "EN": ("Subscriptions", "Mark as cancelled", "Cancelled", "You avoided a future charge of TRY 80.00 by canceling your free trial."),
        "TR": ("Abonelikler", "İptal edildi olarak işaretle", "İptal edildi", "Ücretsiz denemenizi iptal ederek ₺80,00 tutarındaki gelecek bir ödemeden kaçındınız."),
    }.items():
        if language == "TR":
            trial_sub = subscription(page, headers, "QA Apple Music TR", 80, category="MUSIC",
                                     trialEndsAt=f"{TRIAL_END}T00:00:00Z")
            page.reload()
        page.get_by_role("button", name=language, exact=True).click()
        navigate(page, labels[0])
        row = page.get_by_test_id(f"sub-{trial_sub['id']}")
        endpoint = f"/subscriptions/{trial_sub['id']}"
        with page.expect_response(lambda response: matches(response, endpoint, "PATCH")) as changed:
            row.get_by_role("button", name=labels[1]).click()
        assert changed.value.ok and changed.value.json()["status"] == "CANCELLED"
        expect(row.locator(".sub-status")).to_have_text(labels[2])
        notice = page.locator(".toast")
        expect(notice).to_be_visible()
        message_visible = page.get_by_text(labels[3], exact=False).count() > 0
        evidence["actualCancellation"].append({
            "locale": language, "httpStatus": changed.value.status, "newStatus": "CANCELLED",
            "actualToast": notice.inner_text(), "expectedMessage": labels[3], "avoidedChargeMessageVisible": message_visible,
            "screenshot": capture(page, output, f"actual-cancellation-{language.lower()}"),
            "result": "pass" if message_visible else "fail",
        })
    page.get_by_role("button", name="EN", exact=True).click()
    paid_row = page.get_by_test_id(f"sub-{paid['id']}")
    with page.expect_response(lambda response: matches(response, f"/subscriptions/{paid['id']}", "PATCH")) as changed:
        paid_row.get_by_role("button", name="Mark as cancelled").click()
    assert changed.value.ok and changed.value.json()["status"] == "CANCELLED"
    expect(paid_row.locator(".sub-status")).to_have_text("Cancelled")
    expect(page.locator(".toast")).to_have_text("Status changed to Cancelled.")
    expect(page.get_by_text("You avoided a future charge", exact=False)).to_have_count(0)
    evidence["paidCancellation"] = {"httpStatus": changed.value.status, "statusToast": page.locator(".toast").inner_text(),
                                    "screenshot": capture(page, output, "actual-paid-cancellation")}
    return all(row["result"] == "pass" for row in evidence["actualCancellation"])


def budget(page, output, evidence):
    headers = account(page, "budget")
    assert page.request.put("/budget", headers=headers, data={"amount": 1000, "currency": "TRY"}).ok
    sub = subscription(page, headers, "QA budget monthly", 790)
    prior_path = output.parent / "FE-BUD-08" / "results.json"
    prior_cases = json.loads(prior_path.read_text(encoding="utf-8"))["cases"]
    prior = next(case for case in prior_cases if case["budget"]["usedPercent"] == 101)
    assert int(prior["ariaValueNow"]) > int(prior["ariaValueMax"])
    evidence["prior101"] = {"ariaValueNow": prior["ariaValueNow"], "ariaValueMax": prior["ariaValueMax"],
                           "ariaValueText": prior["percentage"], "source": "../FE-BUD-08/results.json"}
    evidence["cases"] = []
    for locale in ("EN", "TR"):
        for spent, percent, status, alert, color in CASES:
            assert page.request.patch(f"/subscriptions/{sub['id']}", headers=headers, data={"price": spent}).ok
            with page.expect_response(lambda response: matches(response, "/dashboard/summary", "GET") and response.ok) as reply:
                page.reload()
            api = reply.value.json()["budget"]
            assert api["usedPercent"] == percent and api["status"] == status and api["spent"] == spent
            page.get_by_role("button", name=locale, exact=True).click()
            card = page.get_by_test_id("budget")
            ring = card.get_by_test_id("budget-ring")
            visible_percent = f"{percent}%" if locale == "EN" else f"%{percent}"
            expect(ring).to_have_text(visible_percent)
            expect(ring).to_have_attribute("data-level", status)
            expect(ring).to_have_attribute("aria-hidden", "true")
            meter = card.get_by_role("meter", name="Budget used" if locale == "EN" else "Kullanılan bütçe")
            expect(meter).to_have_attribute("aria-valuenow", str(min(percent, 100)))
            expect(meter).to_have_attribute("aria-valuemax", "100")
            expect(meter).to_have_attribute("aria-valuetext", f"{percent}%")
            expected_alert = alert
            if locale == "TR" and alert:
                expected_alert = (f"Bütçe aşıldı (%{percent})." if status == "EXCEEDED"
                                  else f"Bütçenize yaklaşıyorsunuz (%{percent}).")
            if expected_alert:
                expect(card.get_by_role("alert")).to_have_text(expected_alert)
            else:
                expect(card.get_by_role("alert")).to_have_count(0)
            ring_fill = ring.locator(".ring-fill")
            ring_color = ring_fill.evaluate("(element) => getComputedStyle(element).stroke")
            dash, circumference = map(float, ring_fill.get_attribute("stroke-dasharray").split())
            bar = meter.locator(".meter-fill")
            bar_color, bar_width = bar.evaluate("(element) => [getComputedStyle(element).backgroundColor, element.style.width]")
            observed = {"locale": locale, "percent": percent, "apiBudget": api, "ringText": ring.text_content(),
                        "ringStroke": ring_color, "ringFillPercent": round(100 * dash / circumference, 3),
                        "barColor": bar_color, "barWidth": bar_width,
                        "ariaValueNow": meter.get_attribute("aria-valuenow"),
                        "ariaValueMax": meter.get_attribute("aria-valuemax"),
                        "ariaValueText": meter.get_attribute("aria-valuetext"),
                        "alert": card.get_by_role("alert").all_text_contents(),
                        "screenshot": capture(card, output, f"budget-{locale.lower()}-{percent}")}
            evidence["cases"].append(observed)
            assert ring_color == bar_color == color, (ring_color, bar_color, color)
            assert math.isclose(100 * dash / circumference, min(percent, 100), abs_tol=0.01)
            assert bar_width == f"{min(percent, 100)}%"
    return True


def grouping(page, output, evidence):
    headers = account(page, "groups")
    subscription(page, headers, "QA Music", 20, category="MUSIC")
    subscription(page, headers, "QA Video", 30, category="VIDEO")
    page.reload()
    navigate(page, "Subscriptions")
    toggle = page.get_by_role("button", name="Group by category")
    expect(toggle).to_have_attribute("aria-pressed", "false")
    grouped = page.get_by_test_id("grouped-list")
    expect(grouped).to_have_count(0)

    def snapshot(stage, expected):
        rows = page.locator("article.sub .sub-name")
        expect(rows).to_have_count(sum(map(len, expected.values())))
        actual = {}
        for name, members in expected.items():
            region = grouped.get_by_role("region", name=f"{name} ({len(members)})")
            names = region.locator(".sub-name")
            expect(names).to_have_count(len(members))
            actual[name] = sorted(names.all_text_contents())
            assert actual[name] == sorted(members)
        assert sorted(rows.all_text_contents()) == sorted(member for members in expected.values() for member in members)
        evidence.setdefault("stages", {})[stage] = actual

    expect(page.locator("article.sub .sub-name")).to_have_text(["QA Music", "QA Video"])
    evidence["flatDefault"] = capture(page, output, "flat-default")
    toggle.click()
    expect(toggle).to_have_attribute("aria-pressed", "true")
    snapshot("grouped", {"Music": ["QA Music"], "Video & TV": ["QA Video"]})
    evidence["groupedEN"] = capture(page, output, "grouped-en")
    page.get_by_role("button", name="+ Add subscription").click()
    dialog = page.get_by_role("dialog")
    dialog.locator("#f-name").fill("QA Other")
    dialog.locator("#f-date").fill(RENEWAL)
    dialog.locator("#f-price").fill("15")
    dialog.get_by_role("button", name="Save", exact=True).click()
    expect(dialog).to_have_count(0)
    snapshot("created", {"Music": ["QA Music"], "Video & TV": ["QA Video"], "Other": ["QA Other"]})
    row = page.locator("article.sub").filter(has=page.get_by_role("heading", name="QA Other", exact=True))
    row.get_by_role("button", name="Edit").click()
    dialog.locator("#f-name").fill("QA Renamed")
    dialog.get_by_role("button", name="Save", exact=True).click()
    expect(dialog).to_have_count(0)
    snapshot("edited", {"Music": ["QA Music"], "Video & TV": ["QA Video"], "Other": ["QA Renamed"]})
    row = page.locator("article.sub").filter(has=page.get_by_role("heading", name="QA Renamed", exact=True))
    row.get_by_role("button", name="Edit").click()
    dialog.locator("#f-category").select_option("MUSIC")
    dialog.get_by_role("button", name="Save", exact=True).click()
    expect(dialog).to_have_count(0)
    snapshot("categoryChanged", {"Music": ["QA Music", "QA Renamed"], "Video & TV": ["QA Video"]})
    expect(grouped.get_by_role("region", name="Other (1)")).to_have_count(0)
    evidence["afterMove"] = capture(page, output, "category-moved")
    row.get_by_role("button", name="Delete").click()
    page.get_by_role("alertdialog").get_by_role("button", name="Delete permanently").click()
    expect(row).to_have_count(0)
    snapshot("deleted", {"Music": ["QA Music"], "Video & TV": ["QA Video"]})
    page.get_by_role("button", name="TR", exact=True).click()
    tr_toggle = page.get_by_role("button", name="Kategoriye göre grupla")
    expect(tr_toggle).to_have_attribute("aria-pressed", "true")
    snapshot("groupedTR", {"Müzik": ["QA Music"], "Video ve dizi": ["QA Video"]})
    evidence["groupedTR"] = capture(page, output, "grouped-tr")
    tr_toggle.click()
    expect(tr_toggle).to_have_attribute("aria-pressed", "false")
    expect(grouped).to_have_count(0)
    expect(page.locator("article.sub .sub-name")).to_have_text(["QA Music", "QA Video"])
    evidence["flatRestored"] = True
    return True


def run(snapshot, root):
    with tempfile.TemporaryDirectory(prefix="sts-pr106-") as folder:
        temporary = Path(folder)
        with socket.socket() as listener:
            listener.bind(("127.0.0.1", 0))
            port = listener.getsockname()[1]
        url = f"http://127.0.0.1:{port}"
        env = {**os.environ, "HOST": "127.0.0.1", "PORT": str(port), "NODE_ENV": "production",
               "AUTH_TEST_TOKENS": "off", "JWT_SECRET": secrets.token_hex(32),
               "DB_PATH": str(temporary / "qa.sqlite"), "STATIC_DIR": str(snapshot / "src/frontend/dist"),
               "SMTP_URL": "", "REMINDER_INTERVAL_MINUTES": "0"}
        with (temporary / "server.log").open("w", encoding="utf-8") as log:
            server = subprocess.Popen(["node", "dist/server.js"], cwd=snapshot / "src/backend",
                                      env=env, stdout=log, stderr=subprocess.STDOUT)
            try:
                wait_for_backend(url, server)
                with sync_playwright() as playwright:
                    browser = playwright.chromium.launch(executable_path=os.environ["CHROME_PATH"])
                    all_passed = True
                    for issues, directory, check in [
                        ([102], "PR106-trial", trial), ([79, 104], "PR106-budget", budget),
                        ([66], "PR106-groups", grouping),
                    ]:
                        output = root / directory
                        output.mkdir(parents=True, exist_ok=True)
                        evidence = {"issues": issues, "implementationCommit": IMPLEMENTATION,
                                    "qaCommit": QA_COMMIT, "chrome": browser.version,
                                    "storage": "Loopback API and temporary SQLite"}
                        page = browser.new_page(base_url=url, locale="en-US", viewport={"width": 1366, "height": 768})
                        try:
                            passed = check(page, output, evidence)
                        except Exception as error:
                            passed = False
                            evidence["error"] = str(error).replace(url, "<loopback>") or type(error).__name__
                            evidence["failureScreenshot"] = capture(page, output, "failure")
                        finally:
                            page.close()
                        all_passed &= passed
                        evidence["result"] = "pass" if passed else "fail"
                        (output / "browser-results.json").write_text(
                            json.dumps(evidence, ensure_ascii=False, indent=2) + "\n", encoding="utf-8",
                        )
                        print(f"{issues}: {evidence['result']}", flush=True)
                    browser.close()
                    return all_passed
            finally:
                server.terminate()
                server.wait(timeout=10)


if __name__ == "__main__":
    raise SystemExit(0 if run(Path(sys.argv[1]).resolve(), Path(sys.argv[2]).resolve()) else 1)
