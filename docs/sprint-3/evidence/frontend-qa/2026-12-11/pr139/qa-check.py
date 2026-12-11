"""Real Chrome password-reset acceptance against local, isolated builds."""
import asyncio
import hashlib
import json
import os
import re
import sqlite3
from pathlib import Path
from uuid import uuid4

from playwright.async_api import async_playwright, expect

root = Path(os.environ["QA_TARGET_OUTPUT"])
backend_log = Path(os.environ["QA_PR139_LOG"])
db = os.environ["QA_PR139_DB"]
production = os.environ["E2E_URL"]
development = os.environ["QA_PR139_DEV_URL"]
old = f"QA-old-{uuid4().hex}"
new = f"QA-new-{uuid4().hex}"
labels = {
    "EN": ("Forgot password?", "Reset your password", "Set a new password", "Request a new link", "This reset link is invalid, already used or expired.", "Enter a valid e-mail address.", "The two passwords are not the same."),
    "TR": ("Şifremi unuttum", "Şifrenizi sıfırlayın", "Yeni şifre belirle", "Yeni bağlantı iste", "Bu sıfırlama bağlantısı geçersiz, kullanılmış veya süresi dolmuş.", "Geçerli bir e-posta adresi girin.", "İki şifre aynı değil."),
}

async def request_link(context, page, base, lang, known=True, check_validation=False):
    email = f"qa-reset-{uuid4().hex[:12]}@example.com"
    if known:
        registered = await context.request.post(production + "auth/register", data={"email": email, "password": old})
        assert registered.status == 201, registered.status
    await page.goto(base)
    await page.get_by_role("button", name=lang, exact=True).click()
    await page.get_by_role("button", name=labels[lang][0], exact=True).click()
    await expect(page.get_by_role("heading", level=1)).to_have_text(labels[lang][1])
    submit = page.locator("form button[type=submit]")
    if check_validation:
        await page.locator("#a-email").fill("invalid")
        await submit.click()
        await expect(page.get_by_role("alert")).to_have_text(labels[lang][5])
    await page.locator("#a-email").fill(email)
    async with page.expect_response(lambda res: res.url.endswith("/auth/forgot-password")) as result:
        await submit.click()
    assert (await result.value).status == 202
    await expect(page.get_by_role("status")).to_contain_text(email)
    if not known:
        assert email not in backend_log.read_text(encoding="utf-8")
        return email, None
    for _ in range(30):
        lines = backend_log.read_text(encoding="utf-8")
        match = re.search(r"\[mail\] to=" + re.escape(email) + r"[^\n]*\n(?:(?!\[mail\]).)*?\?reset=([\w-]+)", lines, re.S)
        if match:
            expected_subject = "şifre sıfırlama" if lang == "TR" else "reset your password"
            assert expected_subject in match.group(0) and "30" in lines[match.end():match.end()+160]
            return email, match.group(1)
        await asyncio.sleep(.1)
    raise AssertionError("Local log mailer did not emit a reset link")

async def open_reset(page, base, token, lang):
    await page.goto(base + "?qa=1&reset=" + token + "#form")
    await expect(page.locator("h1")).to_have_text(labels[lang][2], timeout=2500)
    assert "reset=" not in page.url and "?qa=1#form" in page.url

async def submit_reset(page, password=new, confirmation=new):
    await page.locator("#a-password").fill(password)
    await page.locator("#a-confirm").fill(confirmation)
    await page.locator("form button[type=submit]").click()

async def check_layout_and_keyboard(page):
    data = await page.locator("form").evaluate("""form => {
      const viewport = document.documentElement.clientWidth;
      return {
        viewport, pageWidth: document.documentElement.scrollWidth,
        controls: [...form.querySelectorAll('input, button')].map(el => {
          const r = el.getBoundingClientRect();
          return {left:r.left, right:r.right, width:r.width, height:r.height};
        })
      };
    }""")
    assert data["pageWidth"] <= data["viewport"] + 1, data
    assert all(x["width"] > 0 and x["height"] > 0 and x["left"] >= -1 and x["right"] <= data["viewport"] + 1 for x in data["controls"]), data
    await expect(page.locator("#a-password")).to_be_focused()
    await page.keyboard.press("Tab")
    await expect(page.locator(".pw-row button")).to_be_focused()
    await page.keyboard.press("Space")
    await expect(page.locator("#a-password")).to_have_attribute("type", "text")
    await page.keyboard.press("Space")
    await expect(page.locator("#a-password")).to_have_attribute("type", "password")
    await page.keyboard.press("Tab")
    await expect(page.locator("#a-confirm")).to_be_focused()
    await page.keyboard.press("Tab")
    await expect(page.locator("form button[type=submit]")).to_be_focused()
    return data

async def case(page, context, lang, name, base, screenshot):
    if name == "request-form-keyboard":
        await page.goto(base)
        await page.get_by_role("button", name=lang, exact=True).click()
        await page.get_by_role("button", name=labels[lang][0], exact=True).focus()
        await page.keyboard.press("Enter")
        await expect(page.locator("h1")).to_be_focused()
        assert await page.evaluate("document.documentElement.scrollWidth <= document.documentElement.clientWidth")
        for selector in ("#a-email", "form button[type=submit]", ".auth-switch button"):
            await page.keyboard.press("Tab")
            field = page.locator(selector)
            await expect(field).to_be_focused()
            await expect(field).to_be_in_viewport()
        await page.keyboard.press("Enter")
        await expect(page.locator("#a-password")).to_be_visible()
        return {"keyboardOrder": ["email", "submit", "back"]}
    if name == "unknown-email":
        await request_link(context, page, base, lang, known=False, check_validation=True)
        return {}
    email, token = await request_link(context, page, base, lang, check_validation=name == "valid")
    if name == "strictmode":
        await page.goto(base + "?reset=" + token)
        await page.locator("h1").wait_for()
        return {"resetVisible": await page.locator("#a-confirm").is_visible(),
                "heading": await page.locator("h1").inner_text(), "tokenRemoved": "reset=" not in page.url}
    if name == "expired":
        with sqlite3.connect(db) as connection:
            cursor = connection.execute("UPDATE password_resets SET expires_at = ? WHERE token_hash = ?",
                                        ("2000-01-01T00:00:00.000Z", hashlib.sha256(token.encode()).hexdigest()))
            assert cursor.rowcount == 1
    if name in ("signed-in-request-new", "signed-in-valid"):
        login = await context.request.post(production + "auth/login", data={"email": email, "password": old})
        assert login.ok
        session = await login.json()
        await page.evaluate("(s) => localStorage.setItem('sts.session', JSON.stringify(s))",
                            {"token": session["token"], "email": session["user"]["email"]})
    if name in ("invalid", "signed-in-request-new"):
        token = ("a" if token[0] != "a" else "b") + token[1:]
    await open_reset(page, base, token, lang)
    if name == "signed-in-valid":
        await submit_reset(page, "A" * 129, "A" * 129)
        await expect(page.get_by_role("alert")).to_contain_text("128")
        async with page.expect_response(lambda res: res.url.endswith("/auth/reset-password")) as completed:
            await submit_reset(page)
        assert (await completed.value).status == 200
        await expect(page.locator(".nav")).to_be_visible()
        return {"overlongPasswordRejected": True, "workspaceOpened": True}
    if name in ("valid", "used"):
        if name == "valid":
            layout = await check_layout_and_keyboard(page)
            await page.screenshot(path=screenshot.with_name(screenshot.stem + "-reset.png"), full_page=True)
            await submit_reset(page, "short", "short")
            await expect(page.get_by_role("alert")).to_contain_text("8")
            await submit_reset(page, new, "different password")
            await expect(page.get_by_role("alert")).to_have_text(labels[lang][6])
        async with page.expect_response(lambda res: res.url.endswith("/auth/reset-password")) as completed:
            await submit_reset(page)
        assert (await completed.value).status == 200
        await expect(page.locator(".nav")).to_be_visible()
        assert await page.evaluate("JSON.parse(localStorage.getItem('sts.session')).email") == email
        if name == "valid":
            await page.evaluate("localStorage.removeItem('sts.session')")
            await page.reload()
            await page.locator("#a-email").fill(email)
            await page.locator("#a-password").fill(old)
            async with page.expect_response(lambda res: res.url.endswith("/auth/login")) as rejected:
                await page.locator("form button[type=submit]").click()
            assert (await rejected.value).status == 401
            await expect(page.get_by_role("alert")).to_be_visible()
            await page.locator("#a-password").fill(new)
            await page.locator("form button[type=submit]").click()
            await expect(page.locator(".nav")).to_be_visible()
            return {"layout": layout, "oldPasswordHttp": 401, "newLogin": True}
        await page.evaluate("localStorage.removeItem('sts.session')")
        await open_reset(page, base, token, lang)
    async with page.expect_response(lambda res: res.url.endswith("/auth/reset-password")) as rejected:
        await submit_reset(page)
    res = await rejected.value
    assert res.status == 400 and (await res.json())["code"] == "INVALID_RESET_TOKEN"
    await expect(page.get_by_role("alert")).to_contain_text(labels[lang][4])
    if name == "signed-in-request-new":
        await page.screenshot(path=screenshot.with_name(screenshot.stem + "-error.png"), full_page=True)
    await page.get_by_role("button", name=labels[lang][3], exact=True).click()
    if name == "signed-in-request-new":
        await page.locator(".nav, #a-email").first.wait_for()
        return {"requestFormVisible": await page.locator("#a-email").is_visible(),
                "workspaceVisible": await page.locator(".nav").is_visible()}
    await expect(page.locator("h1")).to_have_text(labels[lang][1])
    return {"http": 400, "requestFormVisible": True}

async def main():
    root.mkdir(parents=True, exist_ok=True)
    results = {"commit": os.environ["QA_TARGET_COMMIT"], "cases": []}
    async with async_playwright() as p:
        browser = await p.chromium.launch(executable_path=os.environ["CHROME_PATH"])
        results["chrome"] = browser.version
        for lang in labels:
            for viewport in ("desktop", "mobile"):
                settings = {"viewport": {"width": 1366, "height": 768} if viewport == "desktop" else {"width": 390, "height": 844}}
                if viewport == "mobile":
                    settings.update(is_mobile=True, has_touch=True)
                cases = [("request-form-keyboard", "production"), ("signed-in-valid", "production")] if os.environ.get("QA_PR139_SUPPLEMENT") else [("strictmode", "development"), ("strictmode", "production"),
                                   ("valid", "production"), ("invalid", "production"),
                                   ("expired", "production"), ("used", "production"),
                                   ("unknown-email", "production"), ("signed-in-request-new", "production")]
                for name, mode in cases:
                    context = await browser.new_context(**settings)
                    page = await context.new_page()
                    page_errors = []
                    page.on("pageerror", lambda error: page_errors.append(str(error)))
                    screenshot = root / f"{lang}-{viewport}-{mode}-{name}.png"
                    record = {"language": lang, "viewport": viewport, "mode": mode, "scenario": name}
                    try:
                        record.update(await case(page, context, lang, name, development if mode == "development" else production, screenshot))
                        details = record.get("resetVisible", record.get("requestFormVisible", True))
                        record["status"] = "Pass" if details and not page_errors else "Fail"
                    except Exception as exc:
                        record.update(status="Fail", error=re.sub(r'(reset=)[\w-]+', r'\1[REDACTED]', str(exc)))
                    record["pageErrors"] = page_errors
                    await page.screenshot(path=screenshot, full_page=True)
                    await context.close()
                    results["cases"].append(record)
                    print(json.dumps(record, ensure_ascii=True), flush=True)
                    (root / "results.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
        await browser.close()

if __name__ == "__main__":
    asyncio.run(main())
