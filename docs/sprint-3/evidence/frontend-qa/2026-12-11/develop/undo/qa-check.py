"""Timed Chrome checks for Undo across a base-currency change."""

import asyncio
import json
import os
from datetime import date, timedelta
from pathlib import Path
from uuid import uuid4

from playwright.async_api import async_playwright, expect


OBSERVE = """() => {
  window.qaUndoEvents = [];
  const record = () => {
    const toast = document.querySelector('.toast-box [role=status]');
    const undo = !!document.querySelector('.toast-undo');
    const text = toast?.textContent.trim() ?? '';
    const last = window.qaUndoEvents.at(-1);
    if (last?.undo !== undo || last?.text !== text) {
      window.qaUndoEvents.push({kind: 'toast', ms: performance.now(), undo, text});
    }
  };
  document.querySelector('header select').addEventListener('change', event => {
    window.qaUndoEvents.push({kind: 'currency-change', ms: performance.now(), base: event.target.value});
  }, true);
  new MutationObserver(record).observe(document.body, {subtree: true, childList: true, characterData: true});
  record();
}"""


async def run_case(browser, root, locale, status, switch):
    url = os.environ["E2E_URL"]
    context = await browser.new_context(locale=locale, viewport={"width": 1366, "height": 768})
    page = await context.new_page()
    page_errors = []
    page.on("pageerror", lambda error: page_errors.append(str(error)))
    await page.goto(url)
    await page.get_by_role("button", name="EN", exact=True).click()
    await page.get_by_text("Create one", exact=True).click()
    await page.locator("#a-email").fill(f"qa-undo-{uuid4().hex[:10]}@example.com")
    await page.locator("#a-password").fill(f"QA-{uuid4().hex}")
    await page.locator("form button[type=submit]").click()
    await page.get_by_text("Try with sample data", exact=True).wait_for()
    token = await page.evaluate("JSON.parse(localStorage.getItem('sts.session')).token")
    auth = {"Authorization": f"Bearer {token}"}
    renewal_date = (date.today() + timedelta(days=15)).isoformat() + "T00:00:00Z"
    seed = await context.request.post(url + "subscriptions", headers=auth, data={
        "name": "QA Undo Fixture", "category": "VIDEO", "currency": "EUR",
        "price": 12.34, "billingCycle": "MONTHLY", "renewalDate": renewal_date,
    })
    assert seed.status == 201, seed.status
    seed_row = await seed.json()
    endpoint = "/subscriptions/" + seed_row["id"]
    api_url = url.rstrip("/") + endpoint

    async def state():
        response = await context.request.get(api_url, headers=auth)
        assert response.ok
        item = await response.json()
        return {key: item[key] for key in ("id", "status", "price", "currency")}

    before = await state()
    assert before["status"] == "ACTIVE"
    await page.reload()
    if locale == "tr-TR":
        await page.get_by_role("button", name="TR", exact=True).click()
    await page.locator(".nav button").nth(1).click()
    row = page.get_by_test_id("sub-" + seed_row["id"])
    await expect(row.locator(".sub-status")).to_have_class("badge sub-status ACTIVE")
    currency = page.locator("header select")
    await expect(currency).to_have_value("TRY")
    await page.evaluate(OBSERVE)
    patches = []
    page.on("request", lambda request: patches.append(request.post_data_json)
            if request.method == "PATCH" and request.url.endswith(endpoint) else None)

    buttons = {
        "en-US": {"CANCELLED": "Mark as cancelled", "PAUSED": "Pause"},
        "tr-TR": {"CANCELLED": "İptal edildi olarak işaretle", "PAUSED": "Duraklat"},
    }
    async with page.expect_response(lambda response: response.url.endswith(endpoint)
                                    and response.request.method == "PATCH") as changed:
        await row.get_by_role("button", name=buttons[locale][status], exact=True).click()
    change_result = await changed.value
    assert change_result.ok
    assert (await change_result.json())["status"] == status
    undo = page.locator(".toast-undo")
    await expect(undo).to_be_visible()
    onset = await page.evaluate("window.qaUndoEvents.find(e => e.kind === 'toast' && e.undo).ms")
    after_change = await state()
    assert after_change["status"] == status
    stem = f"{locale}-{status.lower()}-{'switch' if switch else 'control'}"
    await page.screenshot(path=root / f"{stem}-before.png")

    if switch:
        async with page.expect_response(lambda response: "/dashboard/summary?baseCurrency=USD" in response.url) as refresh:
            await currency.select_option("USD")
        assert (await (await refresh.value).json())["baseCurrency"] == "USD"
        await expect(currency).to_have_value("USD")
        await page.screenshot(path=root / f"{stem}-after-switch.png")

    sample_elapsed = await page.evaluate("performance.now()") - onset
    available = await undo.is_visible()
    assert sample_elapsed < 4500, sample_elapsed
    await page.wait_for_function("(onset) => performance.now() - onset >= 5500", arg=onset)
    available_late = await undo.is_visible()
    if available_late:
        async with page.expect_response(lambda response: response.url.endswith(endpoint)
                                        and response.request.method == "PATCH") as reverted:
            await undo.click()
        revert_response = await reverted.value
        assert revert_response.ok
        assert (await revert_response.json())["status"] == "ACTIVE"
        await expect(row.locator(".sub-status")).to_have_class("badge sub-status ACTIVE")
    else:
        revert_response = None
    final = await state()
    await page.screenshot(path=root / f"{stem}-final.png")
    events = await page.evaluate("window.qaUndoEvents")
    loss = next((e for e in events if e["kind"] == "toast" and e["ms"] > onset and not e["undo"]), None)
    switch_event = next((e for e in events if e["kind"] == "currency-change"), None)
    assert final["price"] == before["price"] and final["currency"] == before["currency"]
    expected_patches = [{"status": status}] + ([{"status": "ACTIVE"}] if available_late else [])
    assert patches == expected_patches, patches
    assert final["status"] == ("ACTIVE" if available_late else status)
    if not switch:
        assert available and available_late, events
    assert available and available_late and final["status"] == "ACTIVE", events
    assert not page_errors, page_errors
    await undo.wait_for(state="hidden", timeout=12000)
    await page.evaluate("window.qaUndoEvents.length = 0")
    await row.get_by_role("button", name=buttons[locale][status], exact=True).click()
    await expect(undo).to_be_visible()
    expiry_onset = await page.evaluate("window.qaUndoEvents.find(e => e.kind === 'toast' && e.undo).ms")
    if switch:
        await page.wait_for_function("(onset) => performance.now() - onset >= 2500", arg=expiry_onset)
        await currency.select_option("TRY")
        await expect(undo).to_be_visible()
    await undo.wait_for(state="hidden", timeout=10000)
    expiry_events = await page.evaluate("window.qaUndoEvents")
    expiry_end = next(e["ms"] for e in expiry_events if e["kind"] == "toast" and not e["undo"] and e["ms"] > expiry_onset)
    expiry_ms = expiry_end - expiry_onset
    assert 6800 <= expiry_ms <= 7600, expiry_ms
    assert (await state())["status"] == status
    await context.close()
    return {
        "natural_expiry_ms": round(expiry_ms, 1),
        "natural_expiry_events": expiry_events,
        "locale": locale, "action": status, "changed_base": switch, "file_prefix": stem,
        "initial_state": before, "state_after_status_action": after_change, "final_state": final,
        "initial_patch_http": change_result.status, "undo_patch_http": revert_response.status if revert_response else None,
        "patch_bodies": patches, "sample_ms_after_undo_appeared": round(sample_elapsed, 1),
        "undo_visible_at_sample": available, "undo_visible_at_5500ms": available_late,
        "switch_ms_after_undo_appeared": round(switch_event["ms"] - onset, 1) if switch_event else None,
        "undo_disappeared_ms_after_appearing": round(loss["ms"] - onset, 1) if loss else None,
        "toast_events": events, "page_errors": page_errors,
    }


async def main():
    root = Path(os.environ["QA_TARGET_OUTPUT"])
    root.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(executable_path=os.environ["CHROME_PATH"])
        result = {"commit": os.environ["QA_TARGET_COMMIT"], "chrome": browser.version, "cases": []}
        for locale in ("en-US", "tr-TR"):
            for status in ("CANCELLED", "PAUSED"):
                for switch in (True, False):
                    try:
                        case = await run_case(browser, root, locale, status, switch)
                    except Exception as exc:
                        case = {"locale": locale, "action": status, "changed_base": switch, "error": str(exc)}
                    result["cases"].append(case)
                    print(json.dumps(case, ensure_ascii=False), flush=True)
                    (root / "results.json").write_text(json.dumps(result, ensure_ascii=False, indent=2), encoding="utf-8")
        assert all("error" not in case for case in result["cases"])


if __name__ == "__main__":
    asyncio.run(main())
