"""FE-BUD-08 browser evidence using the built UI and API with temporary SQLite.

Build src/frontend and src/backend before running. Install Python Playwright,
put Node.js 22 on PATH, and set CHROME_PATH to the installed Chrome executable.
Pass the evidence directory as the sole argument.
"""

import json
import os
import socket
import subprocess
import sys
import tempfile
import time
from datetime import date, timedelta
from importlib.metadata import version
from pathlib import Path
from urllib.error import URLError
from urllib.request import urlopen

from playwright.sync_api import expect, sync_playwright


SRC = Path(__file__).resolve().parents[2]
LIMIT = 1000
CASES = [
    (790, 79, "OK", None, "rgb(4, 120, 87)"),
    (800, 80, "WARNING", "You are close to your budget (80%).", "rgb(217, 119, 6)"),
    (1000, 100, "WARNING", "You are close to your budget (100%).", "rgb(217, 119, 6)"),
    (1010, 101, "EXCEEDED", "Budget exceeded (101%).", "rgb(220, 38, 38)"),
]


def wait_for_backend(url, server):
    for _ in range(100):
        if server.poll() is not None:
            raise RuntimeError("Backend exited before it became ready")
        try:
            with urlopen(f"{url}/health", timeout=1) as response:
                if response.status == 200:
                    return
        except URLError:
            time.sleep(0.1)
    raise RuntimeError("Backend readiness timed out")


def run_cases(url, output, evidence):
    with sync_playwright() as playwright:
        browser = playwright.chromium.launch(executable_path=os.environ["CHROME_PATH"])
        evidence["chrome"] = browser.version
        viewport = {"width": 1366, "height": 768}
        page = browser.new_page(locale="en-US", viewport=viewport)
        page.goto(url)
        page.get_by_text("Create one", exact=True).click()
        page.locator("#a-email").fill("budget-boundaries@example.com")
        page.locator("#a-password").fill("QA budget boundaries 1")
        page.locator("form button[type=submit]").click()
        expect(page.get_by_role("button", name="Sign out")).to_be_visible()
        token = page.evaluate("JSON.parse(localStorage.getItem('sts.session')).token")
        api = playwright.request.new_context(
            base_url=url,
            extra_http_headers={"Authorization": f"Bearer {token}", "Accept-Language": "en-US"},
        )
        configured = api.put("/budget", data={"amount": LIMIT, "currency": "TRY"})
        expect(configured).to_be_ok()
        assert configured.json() == {"amount": LIMIT, "currency": "TRY"}
        created = api.post("/subscriptions", data={
            "name": "Budget QA subscription",
            "price": CASES[0][0],
            "currency": "TRY",
            "billingCycle": "MONTHLY",
            "renewalDate": f"{date.today() + timedelta(days=7)}T00:00:00Z",
        })
        expect(created).to_be_ok()
        subscription_url = f"/subscriptions/{created.json()['id']}"

        for spent, percent, status, alert, color in CASES:
            if spent != CASES[0][0]:
                expect(api.patch(subscription_url, data={"price": spent})).to_be_ok()
            with page.expect_response(
                lambda response: "/dashboard/summary?" in response.url
                or response.url.endswith("/dashboard/summary")
            ) as dashboard:
                page.reload()
            response = dashboard.value
            assert response.ok, f"Dashboard summary returned HTTP {response.status}"
            summary = response.json()
            card = page.get_by_test_id("budget")
            expect(card).to_contain_text(f"TRY {spent:,.2f} of TRY {LIMIT:,.2f}")
            meter = card.get_by_role("meter", name="Budget used")
            fill = meter.locator(".meter-fill")
            screenshot = f"budget-{percent}.png"
            card.screenshot(path=output / screenshot, animations="disabled")
            observed = {
                "apiHttpStatus": response.status,
                "baseCurrency": summary["baseCurrency"],
                "totalMonthlyExpense": summary["totalMonthlyExpense"],
                "budget": summary["budget"],
                "cardClass": card.get_attribute("class"),
                "alerts": card.get_by_role("alert").all_text_contents(),
                "percentage": meter.get_attribute("aria-valuetext"),
                "ariaValueNow": meter.get_attribute("aria-valuenow"),
                "ariaValueMax": meter.get_attribute("aria-valuemax"),
                "fillWidth": fill.evaluate("(element) => element.style.width"),
                "fillColor": fill.evaluate("(element) => getComputedStyle(element).backgroundColor"),
                "screenshot": screenshot,
            }
            evidence["cases"].append(observed)
            assert summary["baseCurrency"] == "TRY"
            assert summary["totalMonthlyExpense"] == spent
            assert summary["budget"] == {
                "limit": LIMIT, "spent": spent, "remaining": LIMIT - spent,
                "usedPercent": percent, "status": status,
            }
            assert observed["cardClass"] == f"card budget {status}"
            assert observed["alerts"] == ([alert] if alert else [])
            assert observed["percentage"] == f"{percent}%"
            assert observed["fillWidth"] == f"{min(percent, 100)}%"
            assert observed["fillColor"] == color
            observed["result"] = "pass"
            print(f"PASS {spent} TRY / {percent}% / {status} / {color}")
        browser.close()


def main(output):
    output.mkdir(parents=True, exist_ok=True)
    evidence = {
        "scenario": "FE-BUD-08 (US-11)",
        "playwright": version("playwright"),
        "node": subprocess.check_output(["node", "--version"], text=True).strip(),
        "storage": "Temporary SQLite",
        "locale": "en-US",
        "budgetLimit": {"amount": LIMIT, "currency": "TRY"},
        "cases": [],
    }
    try:
        with tempfile.TemporaryDirectory(prefix="sts-budget-boundaries-") as temporary:
            with socket.socket() as listener:
                listener.bind(("127.0.0.1", 0))
                port = listener.getsockname()[1]
            url = f"http://127.0.0.1:{port}"
            env = {
                **os.environ, "HOST": "127.0.0.1", "PORT": str(port),
                "NODE_ENV": "production", "AUTH_TEST_TOKENS": "off",
                "DB_PATH": str(Path(temporary) / "budget.sqlite"),
                "STATIC_DIR": str(SRC / "frontend" / "dist"),
                "SMTP_URL": "", "REMINDER_INTERVAL_MINUTES": "0",
            }
            with (Path(temporary) / "backend.log").open("w", encoding="utf-8") as log:
                server = subprocess.Popen(
                    ["node", "--disable-warning=ExperimentalWarning", "dist/server.js"],
                    cwd=SRC / "backend", env=env, stdout=log, stderr=subprocess.STDOUT,
                )
                try:
                    wait_for_backend(url, server)
                    run_cases(url, output, evidence)
                finally:
                    server.terminate()
                    server.wait(timeout=10)
    finally:
        (output / "results.json").write_text(json.dumps(evidence, indent=2) + "\n", encoding="utf-8")


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve())
