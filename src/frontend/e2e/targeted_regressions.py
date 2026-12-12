"""Run #103 and #95 against a built source snapshot using Chrome and temporary SQLite.

Arguments: snapshot root, snapshot commit, evidence root. Set CHROME_PATH
and put Node.js on PATH. The snapshot needs built frontend and backend outputs.
"""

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
from urllib.parse import urlsplit

from playwright.sync_api import expect, sync_playwright

from budget_boundaries import wait_for_backend


EMAIL = "qa-duplicate@example.com"
ORIGINAL_PASSWORD = "QA original password"
OTHER_PASSWORD = "QA other password"
EN_ERROR = "An account with this e-mail address already exists. Sign in instead."
TR_ERROR = "Bu e-posta adresiyle bir hesap zaten var. Giriş yapmayı deneyin."


def matches(response, path, method):
    return urlsplit(response.url).path == path and response.request.method == method


def submit_auth(page, endpoint, email, password):
    page.locator("#a-email").fill(email)
    page.locator("#a-password").fill(password)
    with page.expect_response(lambda response: matches(response, endpoint, "POST")) as reply:
        page.locator("form button[type=submit]").click()
    return reply.value


def create_account(page, email):
    page.get_by_role("button", name="Create one", exact=True).click()
    reply = submit_auth(page, "/auth/register", email, ORIGINAL_PASSWORD)
    assert reply.status == 201
    page.get_by_role("button", name="Sign out").wait_for()
    return reply.json()


def duplicate_registration(page, output, evidence):
    original = create_account(page, EMAIL)
    headers = {"Authorization": f"Bearer {original['token']}"}
    subscription = page.request.post("/subscriptions", headers=headers, data={
        "name": "QA retained subscription",
        "price": 25,
        "currency": "TRY",
        "billingCycle": "MONTHLY",
        "renewalDate": f"{date.today() + timedelta(days=7)}T00:00:00Z",
    })
    assert subscription.status == 201
    retained = subscription.json()
    page.get_by_role("button", name="Sign out").click()
    expect(page.get_by_role("heading", name="Sign in")).to_be_visible()
    assert page.evaluate("localStorage.getItem('sts.session')") is None
    page.get_by_role("button", name="Create one", exact=True).click()
    evidence["initialRegistration"] = {"status": 201, "syntheticSubscriptionCreated": True}
    evidence["duplicateAttempts"] = []

    for variant, address, locale, message in [
        ("exact", EMAIL, "en-US", EN_ERROR),
        ("case", EMAIL.upper(), "en-US", EN_ERROR),
        ("leading-and-trailing-space", f"  {EMAIL}  ", "tr-TR", TR_ERROR),
    ]:
        if locale == "tr-TR":
            page.get_by_role("button", name="TR", exact=True).click()
        reply = submit_auth(page, "/auth/register", address, OTHER_PASSWORD)
        body = reply.json()
        alert = page.get_by_role("alert")
        heading = page.get_by_role("heading", name="Create account" if locale == "en-US" else "Hesap oluştur")
        record = {
            "variant": variant, "locale": locale, "httpStatus": reply.status, "problemCode": body.get("code"),
            "wireEmail": reply.request.post_data_json["email"],
            "returnedSessionToken": "token" in body,
            "registrationScreenStillVisible": heading.is_visible(),
            "sessionAbsent": page.evaluate("localStorage.getItem('sts.session')") is None,
        }
        evidence["duplicateAttempts"].append(record)
        assert reply.status == 409 and body.get("code") == "EMAIL_TAKEN"
        assert not record["returnedSessionToken"] and record["sessionAbsent"]
        expect(heading).to_be_visible()
        expect(alert).to_have_text(message)
        record["visibleError"] = alert.inner_text()
        filename = f"duplicate-{variant}.png"
        page.screenshot(path=output / filename, animations="disabled")
        record["screenshot"] = filename

    # An HTML email input trims surrounding spaces before sending. Exercise the same
    # validation against the local API with literal spaces in the request body.
    spaced_email = f"  {EMAIL.upper()}  "
    direct = page.request.post("/auth/register", data={"email": spaced_email, "password": OTHER_PASSWORD})
    evidence["literalWhitespaceApiCheck"] = {
        "httpStatus": direct.status, "problemCode": direct.json().get("code"),
    }
    assert evidence["literalWhitespaceApiCheck"] == {"httpStatus": 409, "problemCode": "EMAIL_TAKEN"}

    page.get_by_role("button", name="EN", exact=True).click()
    page.get_by_role("button", name="Sign in", exact=True).click()
    signed_in = submit_auth(page, "/auth/login", EMAIL, ORIGINAL_PASSWORD)
    assert signed_in.status == 200
    current = signed_in.json()
    expect(page.get_by_role("button", name="Sign out")).to_be_visible()
    current_headers = {"Authorization": f"Bearer {current['token']}"}
    me = page.request.get("/auth/me", headers=current_headers)
    subscriptions = page.request.get("/subscriptions", headers=current_headers)
    expect(me).to_be_ok()
    expect(subscriptions).to_be_ok()
    evidence["originalAccount"] = {
        "loginHttpStatus": signed_in.status,
        "sameUserId": original["user"]["id"] == current["user"]["id"] == me.json()["id"],
        "sameAccountEmail": original["user"]["email"] == me.json()["email"],
        "sameSubscription": subscriptions.json() == [retained],
        "screenshot": "original-account-restored.png",
    }
    assert all(evidence["originalAccount"][key] for key in ("sameUserId", "sameAccountEmail", "sameSubscription"))
    page.screenshot(path=output / evidence["originalAccount"]["screenshot"], animations="disabled")


def reminders_recovery(page, output, evidence):
    create_account(page, "qa-reminders@example.com")
    endpoint = "**/notifications/settings"
    intercepted = []

    def abort_settings(route):
        if route.request.method == "GET":
            intercepted.append(route.request.method)
            route.abort()
        else:
            route.continue_()

    page.route(endpoint, abort_settings)
    page.get_by_role("button", name="Notifications").click()
    dialog = page.get_by_role("dialog", name="Reminders")
    alert = dialog.get_by_role("alert")
    expect(alert).to_have_text("Could not reach the server. Check your connection and try again.")
    evidence["failedLoad"] = {
        "abortedMethods": intercepted, "visibleError": alert.inner_text(),
        "ariaBusy": dialog.get_attribute("aria-busy"),
        "saveDisabled": dialog.get_by_role("button", name="Save").is_disabled(),
        "screenshot": "settings-load-error.png",
    }
    dialog.screenshot(path=output / evidence["failedLoad"]["screenshot"], animations="disabled")
    assert intercepted == ["GET"]
    expect(dialog).to_have_attribute("aria-busy", "false")
    expect(dialog.get_by_role("button", name="Save")).to_be_disabled()

    page.unroute(endpoint, abort_settings)
    dialog.get_by_role("button", name="Cancel").click()
    expect(dialog).to_have_count(0)
    with page.expect_response(lambda response: matches(response, "/notifications/settings", "GET")) as reply:
        page.get_by_role("button", name="Notifications").click()
    assert reply.value.status == 200
    settings = reply.value.json()
    expect(dialog).to_have_attribute("aria-busy", "false")
    expect(dialog.get_by_role("button", name="Save")).to_be_enabled()
    expect(dialog.get_by_role("alert")).to_have_count(0)
    expect(dialog.locator("#n-email")).to_have_value("qa-reminders@example.com")
    evidence["reopened"] = {
        "httpStatus": reply.value.status, "ariaBusy": dialog.get_attribute("aria-busy"),
        "daysBefore": settings["daysBefore"], "saveEnabled": True, "errorAbsent": True,
        "accountEmailPrefilled": True, "screenshot": "settings-recovered.png",
    }
    dialog.screenshot(path=output / evidence["reopened"]["screenshot"], animations="disabled")


def main(snapshot, commit, root):
    with tempfile.TemporaryDirectory(prefix="sts-qa-103-95-") as temporary:
        with socket.socket() as listener:
            listener.bind(("127.0.0.1", 0))
            port = listener.getsockname()[1]
        url = f"http://127.0.0.1:{port}"
        env = {
            **os.environ, "HOST": "127.0.0.1", "PORT": str(port), "NODE_ENV": "production",
            "AUTH_TEST_TOKENS": "off", "JWT_SECRET": secrets.token_hex(32),
            "DB_PATH": str(Path(temporary) / "qa.sqlite"), "STATIC_DIR": str(snapshot / "src/frontend/dist"),
            "SMTP_URL": "", "REMINDER_INTERVAL_MINUTES": "0",
        }
        with (Path(temporary) / "backend.log").open("w", encoding="utf-8") as log:
            server = subprocess.Popen(
                ["node", "--disable-warning=ExperimentalWarning", "dist/server.js"],
                cwd=snapshot / "src/backend", env=env, stdout=log, stderr=subprocess.STDOUT,
            )
            try:
                wait_for_backend(url, server)
                with sync_playwright() as playwright:
                    browser = playwright.chromium.launch(executable_path=os.environ["CHROME_PATH"])
                    failures = 0
                    for folder, issue, check in [
                        ("FE-AUTH-03", 103, duplicate_registration),
                        ("BUG-NOT-01-post-fix", 95, reminders_recovery),
                    ]:
                        output = root / folder
                        output.mkdir(parents=True, exist_ok=True)
                        evidence = {
                            "issue": issue, "implementationCommit": commit, "chrome": browser.version,
                            "playwright": version("playwright"), "viewport": {"width": 1366, "height": 768},
                            "environment": "Loopback Express API and temporary SQLite; SMTP and scheduler off",
                        }
                        page = browser.new_page(base_url=url, locale="en-US", viewport=evidence["viewport"])
                        try:
                            page.goto(url)
                            check(page, output, evidence)
                            evidence["result"] = "pass"
                        except Exception as error:
                            evidence["result"] = "fail"
                            evidence["error"] = str(error).replace(url, "<loopback>")
                            failures += 1
                            page.screenshot(path=output / "failure.png", animations="disabled")
                        finally:
                            (output / "browser-results.json").write_text(
                                json.dumps(evidence, indent=2, ensure_ascii=False) + "\n", encoding="utf-8",
                            )
                            page.close()
                        print(f"#{issue}: {evidence['result']}", flush=True)
                    browser.close()
                    if failures:
                        raise SystemExit(1)
            finally:
                server.terminate()
                server.wait(timeout=10)


if __name__ == "__main__":
    main(Path(sys.argv[1]).resolve(), sys.argv[2], Path(sys.argv[3]).resolve())
