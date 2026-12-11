"""Validate real Chrome exports and currency display against a disposable API."""

import asyncio
import csv
from decimal import Decimal
from datetime import date, timedelta
import json
import os
from pathlib import Path
from uuid import uuid4
import xml.etree.ElementTree as ET
import zipfile

from playwright.async_api import async_playwright, expect


HEADERS = {
    "EN": ["Name", "Category", "Price", "Currency", "Billing cycle", "Next renewal", "Status", "Trial ends"],
    "TR": ["Ad", "Kategori", "Fiyat", "Para birimi", "Ödeme dönemi", "Sonraki yenileme", "Durum", "Deneme bitişi"],
}
NS = {"x": "http://schemas.openxmlformats.org/spreadsheetml/2006/main"}


def check_xlsx(path, headers, rows):
    with zipfile.ZipFile(path) as archive:
        assert archive.testzip() is None
        sheet = ET.fromstring(archive.read("xl/worksheets/sheet1.xml"))
    assert sheet.find(".//x:pane", NS).get("state") == "frozen"
    assert sheet.find("x:autoFilter", NS).get("ref") == f"A1:H{len(rows) + 1}"
    assert not sheet.findall(".//x:f", NS)
    cells = {c.get("r"): c for c in sheet.findall(".//x:c", NS)}
    for col, header in zip("ABCDEFGH", headers):
        assert cells[f"{col}1"].get("s") == "1"
        assert cells[f"{col}1"].findtext("x:is/x:t", namespaces=NS) == header
    for index, row in enumerate(rows, 2):
        for col, expected in zip("ABCDEFGH", row):
            node = cells.get(f"{col}{index}")
            if col == "C":
                assert node.get("s") == "3"
                assert Decimal(node.findtext("x:v", namespaces=NS)) == Decimal(str(expected))
            elif col in "FH":
                if not expected:
                    assert node is None
                else:
                    assert node.get("s") == "2"
                    actual = date(1899, 12, 30) + timedelta(days=int(node.findtext("x:v", namespaces=NS)))
                    assert actual.isoformat() == expected
            else:
                assert node.get("t") == "inlineStr"
                assert node.findtext("x:is/x:t", namespaces=NS) == expected


async def run_case(browser, root, app, locale, timezone, separator):
    context = await browser.new_context(locale=locale, timezone_id=timezone, viewport={"width": 1366, "height": 768})
    page = await context.new_page()
    await page.goto(os.environ["E2E_URL"])
    await page.get_by_role("button", name="EN", exact=True).click()
    await page.get_by_text("Create one", exact=True).click()
    await page.locator("#a-email").fill(f"qa-export-{uuid4().hex[:8]}@example.com")
    await page.locator("#a-password").fill(f"QA-{uuid4().hex}")
    await page.locator("form button[type=submit]").click()
    await page.get_by_text("Try with sample data", exact=True).wait_for()
    renewal = (date.today() + timedelta(days=50)).isoformat()
    trial = (date.today() + timedelta(days=20)).isoformat()
    fixture = [
        {"name": 'QA İçerik, "Özel"; Çığ', "price": 12.34, "currency": "USD"},
        {"name": "QA Müzik Şöleni", "price": 23.45, "currency": "EUR"},
        {"name": "QA Ğüneş", "price": 34.56, "currency": "TRY", "trialEndsAt": trial},
    ]
    token = await page.evaluate("JSON.parse(localStorage.getItem('sts.session')).token")
    auth = {"Authorization": f"Bearer {token}"}
    for row in fixture:
        response = await context.request.post(os.environ["E2E_URL"] + "subscriptions", headers=auth,
                                              data={**row, "renewalDate": renewal + "T00:00:00Z", "category": "VIDEO",
                                                    "billingCycle": "MONTHLY", **({"trialEndsAt": trial + "T00:00:00Z"} if "trialEndsAt" in row else {})})
        assert response.status == 201, (response.status, await response.json())
    await page.reload()
    if app == "TR":
        await page.get_by_role("button", name="TR", exact=True).click()
    await page.locator(".nav button").nth(1).click()
    await expect(page.locator("article.sub")).to_have_count(3)
    key = f"{app}-{locale}-{timezone.replace('/', '-')}"
    labels = ("Video & TV", "Monthly", "Active") if app == "EN" else ("Video ve dizi", "Aylık", "Aktif")
    assert (await page.locator(".sub-open").all_text_contents()) == [row["name"] for row in fixture]
    rows = [[row["name"], labels[0], row["price"], row["currency"], labels[1], renewal, labels[2],
             row.get("trialEndsAt", "")] for row in fixture]
    downloads = {}
    for ext, label in (("csv", "Download CSV" if app == "EN" else "CSV indir"),
                       ("xlsx", "Download Excel" if app == "EN" else "Excel indir")):
        async with page.expect_download() as event:
            await page.get_by_role("button", name=label, exact=True).click()
        target = root / f"{key}.{ext}"
        await (await event.value).save_as(target)
        downloads[ext] = target
    raw = downloads["csv"].read_bytes()
    assert raw.startswith(b"\xef\xbb\xbf")
    parsed = list(csv.reader(raw.decode("utf-8-sig").splitlines(), delimiter=separator))
    expected_csv = [[*r[:2], f"{r[2]:.2f}".replace(".", "," if separator == ";" else "."), *r[3:]] for r in rows]
    assert parsed == [HEADERS[app], *expected_csv], parsed
    check_xlsx(downloads["xlsx"], HEADERS[app], rows)
    summary = None
    if (app, locale) in (("EN", "en-US"), ("TR", "tr-TR")) and timezone != "Europe/Istanbul":
        original_cards = await page.locator("article.sub").all_text_contents()
        before_data = await (await context.request.get(os.environ["E2E_URL"] + "subscriptions", headers=auth)).json()
        await page.locator(".nav button").nth(0).click()
        total = page.get_by_test_id("total")
        formatter = "([lang, cur, value]) => new Intl.NumberFormat(lang, {style:'currency', currency:cur}).format(value)"
        lang = "en-US" if app == "EN" else "tr-TR"
        expected_try = await page.evaluate(formatter, [lang, "TRY", 1964.76])
        await expect(total).to_have_text(expected_try)
        before = await total.inner_text()
        async with page.expect_response(lambda r: "/dashboard/summary?baseCurrency=USD" in r.url) as changed:
            await page.locator("header select").select_option("USD")
        response = await (await changed.value).json()
        assert response["baseCurrency"] == "USD" and Decimal(str(response["totalMonthlyExpense"])) == Decimal("39.30")
        await expect(total).to_have_text(await page.evaluate(formatter, [lang, "USD", 39.30]))
        message = page.get_by_text("Base currency: USD." if app == "EN" else "Ana para birimi: USD.", exact=False)
        await expect(message).to_contain_text("keeps its own price and currency" if app == "EN" else "kendi fiyatı ve para biriminde kalır")
        await page.screenshot(path=root / f"{app}-currency-toast.png")
        await expect(message).to_be_hidden(timeout=10_000)
        await page.locator(".nav button").nth(1).click()
        note = page.get_by_test_id("currency-note")
        await expect(note).to_contain_text("Totals on the Dashboard are converted to USD" if app == "EN" else "Paneldeki toplamlar USD cinsine çevrilir")
        await page.reload()
        await page.locator(".nav button").nth(1).click()
        await expect(note).to_contain_text("USD")
        assert [s.split() for s in await page.locator("article.sub").all_text_contents()] == [s.split() for s in original_cards]
        after_data = await (await context.request.get(os.environ["E2E_URL"] + "subscriptions", headers=auth)).json()
        assert before_data == after_data
        await page.screenshot(path=root / f"{app}-currency-note.png")
        summary = {"try_display": before, "usd_api_total": response["totalMonthlyExpense"], "rows_unchanged": True}
    await context.close()
    return {"app": app, "browser_locale": locale, "timezone": timezone, "csv_separator": separator,
            "csv_rows": parsed, "xlsx_structure": "Pass", "currency": summary}


async def main():
    root = Path(os.environ["QA_TARGET_OUTPUT"])
    root.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(executable_path=os.environ["CHROME_PATH"])
        cases = [("EN", "en-US", "UTC", ","), ("TR", "tr-TR", "UTC", ";"),
                 ("EN", "tr-TR", "UTC", ";"), ("TR", "en-US", "UTC", ","),
                 ("EN", "en-US", "Europe/Istanbul", ";")]
        results = []
        for case in cases:
            try:
                results.append(await run_case(browser, root, *case))
                print("PASS exports", *case, flush=True)
            except Exception as error:
                results.append({"case": case, "failure": str(error)})
                print("FAIL", *case, error, flush=True)
            finally:
                (root / "export-currency-results.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
        assert all("failure" not in entry for entry in results)


if __name__ == "__main__":
    asyncio.run(main())
