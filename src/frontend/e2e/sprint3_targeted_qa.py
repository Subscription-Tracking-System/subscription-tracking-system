"""Comparative Sprint 3 QA against a production frontend and a disposable local API."""

import asyncio
import json
import os
from pathlib import Path
from uuid import uuid4

from playwright.async_api import async_playwright


FOCUS = """() => {
  const el = document.activeElement;
  return {tag: el.tagName, text: el.textContent.trim(), label: el.getAttribute('aria-label'),
    className: el.className, outer: el.outerHTML.slice(0, 450)};
}"""
CURRENT = "nav button[aria-current=page]"
SIZES = {"desktop": (1366, 768), "mobile": (390, 844)}


async def check_context(browser, url, folder, locale, size):
    width, height = SIZES[size]
    context = await browser.new_context(
        viewport={"width": width, "height": height}, locale=locale,
        is_mobile=size == "mobile", has_touch=size == "mobile", reduced_motion="no-preference",
    )
    page = await context.new_page()
    errors = []
    page.on("pageerror", lambda error: errors.append(str(error)))
    await page.goto(url)
    await page.get_by_role("button", name="EN", exact=True).click()
    await page.get_by_text("Create one", exact=True).click()
    await page.locator("#a-email").fill(f"qa-{uuid4().hex[:10]}@example.com")
    await page.locator("#a-password").fill(f"QA-{uuid4().hex}")
    await page.locator("form button[type=submit]").click()
    await page.get_by_text("Try with sample data", exact=True).click()
    await page.locator(".nav button").nth(1).click()
    row = page.locator("a.sub-open").first
    await row.wait_for()
    if locale == "tr-TR":
        await page.get_by_role("button", name="TR", exact=True).click()
    stem = f"{locale}-{size}"
    focus_results = []
    for key in ("Tab", "Shift+Tab"):
        await row.focus()
        await page.keyboard.press(key)
        expected = await page.evaluate(FOCUS)
        if not os.environ.get("QA_TARGET_NAV_STRESS"):
            await page.screenshot(path=folder / f"{stem}-{key}-expected.png")
        await row.focus()
        await page.keyboard.press("Shift+F10")
        await page.get_by_role("menu").wait_for()
        before = await page.evaluate(FOCUS)
        if not os.environ.get("QA_TARGET_NAV_STRESS"):
            await page.screenshot(path=folder / f"{stem}-{key}-menu.png")
        await page.keyboard.press(key)
        await page.get_by_role("menu").wait_for(state="hidden")
        actual = await page.evaluate(FOCUS)
        if not os.environ.get("QA_TARGET_NAV_STRESS"):
            await page.screenshot(path=folder / f"{stem}-{key}-actual.png")
        focus_results.append({"key": key, "expected": expected, "before": before, "actual": actual,
                              "matches_baseline": expected == actual})

    # CDP sends keyboard input through Chrome. The MutationObserver only records the displayed page.
    cdp = await context.new_cdp_session(page)
    await page.evaluate("""() => {
      window.qaViews = [];
      new MutationObserver(() => {
        const view = document.querySelector('nav button[aria-current=page]')?.dataset.label;
        if (view && window.qaViews.at(-1)?.view !== view) window.qaViews.push({view, ms: performance.now()});
      }).observe(document.querySelector('nav'), {subtree:true, attributes:true, attributeFilter:['aria-current']});
    }""")
    labels = await page.locator("nav button").evaluate_all("(buttons) => buttons.map(b => b.dataset.label)")
    if os.environ.get("QA_TARGET_NAV_STRESS"):
        result = await check_navigation_stress(page, folder, stem, labels, size)
        await context.close()
        return {"locale": locale, "size": size, "viewport": [width, height], "focus": focus_results,
                "navigation_stress": result, "all_page_errors": errors}
    attempts = []
    for index in range(20):
        await page.keyboard.press("1")
        await page.wait_for_timeout(250)
        await page.evaluate("window.qaViews = []")
        error_start = len(errors)
        # Consecutive keydown events for different keys model two quick selections.
        await cdp.send("Input.dispatchKeyEvent", {"type": "keyDown", "key": "2", "code": "Digit2", "windowsVirtualKeyCode": 50})
        gap_ms = (0, 3, 8, 16)[index % 4]
        if gap_ms:
            await page.wait_for_timeout(gap_ms)
        await cdp.send("Input.dispatchKeyEvent", {"type": "keyDown", "key": "3", "code": "Digit3", "windowsVirtualKeyCode": 51})
        await cdp.send("Input.dispatchKeyEvent", {"type": "keyUp", "key": "2", "code": "Digit2", "windowsVirtualKeyCode": 50})
        await cdp.send("Input.dispatchKeyEvent", {"type": "keyUp", "key": "3", "code": "Digit3", "windowsVirtualKeyCode": 51})
        await page.wait_for_timeout(660)
        actual = await page.locator(CURRENT).get_attribute("data-label")
        attempt = {"attempt": index + 1, "requested_gap_ms": gap_ms, "final_view": actual,
                   "expected": labels[2], "sequence": await page.evaluate("window.qaViews"),
                   "page_errors": errors[error_start:]}
        attempts.append(attempt)
        if actual != labels[2] and not any(a.get("screenshot") for a in attempts):
            attempt["screenshot"] = f"{stem}-navigation-actual.png"
            await page.screenshot(path=folder / attempt["screenshot"])

    resize_errors = []
    for _ in range(6):
        await page.keyboard.press("1")
        await page.wait_for_timeout(250)
        error_start = len(errors)
        await page.keyboard.press("2")
        await page.set_viewport_size({"width": width - 12, "height": height})
        await page.wait_for_timeout(250)
        await page.set_viewport_size({"width": width, "height": height})
        resize_errors.append(errors[error_start:])
    result = {"locale": locale, "size": size, "viewport": [width, height], "focus": focus_results,
              "rapid_navigation": attempts, "resize_page_errors": resize_errors, "all_page_errors": errors}
    await context.close()
    return result


async def check_navigation_stress(page, folder, stem, labels, size):
    cdp = await page.context.new_cdp_session(page)
    await page.evaluate("""() => {
      window.qaClicks = [];
      document.querySelector('nav').addEventListener('click', event => {
        const target = event.target.closest('button');
        if (target) window.qaClicks.push({view: target.dataset.label, trusted: event.isTrusted, ms: performance.now()});
      }, true);
      window.addEventListener('keydown', event => {
        const target = document.querySelectorAll('nav button')[Number(event.key) - 1];
        if (target) window.qaClicks.push({view: target.dataset.label, trusted: event.isTrusted, ms: performance.now()});
      }, true);
    }""")
    results = []
    input_types = ("native-keyboard",) if os.environ["QA_TARGET_NAV_STRESS"] == "keyboard" else ("native-pointer", "same-task-dom-click")
    for input_type in input_types:
        for index in range(4):
            await page.locator("nav button").nth(0).click()
            await page.wait_for_timeout(650)
            await page.evaluate("() => { window.qaViews = []; window.qaClicks = []; }")
            if input_type == "native-pointer":
                first = await page.locator("nav button").nth(1).bounding_box()
                second = await page.locator("nav button").nth(2).bounding_box()
                points = [{"x": box["x"] + box["width"] / 2, "y": box["y"] + box["height"] / 2}
                          for box in (first, second)]
                if size == "mobile":
                    events = [("Input.dispatchTouchEvent", {"type": event, "touchPoints": touches})
                              for point in points for event, touches in (("touchStart", [point]), ("touchEnd", []))]
                else:
                    events = [("Input.dispatchMouseEvent", {"type": event, "button": "left", "clickCount": 1, **point})
                              for point in points for event in ("mousePressed", "mouseReleased")]
                await asyncio.gather(*(cdp.send(method, params) for method, params in events))
            elif input_type == "native-keyboard":
                await asyncio.gather(*(cdp.send("Input.dispatchKeyEvent", {
                    "type": "keyDown", "key": key, "code": f"Digit{key}", "windowsVirtualKeyCode": ord(key),
                }) for key in ("2", "3")))
                await asyncio.gather(*(cdp.send("Input.dispatchKeyEvent", {
                    "type": "keyUp", "key": key, "code": f"Digit{key}", "windowsVirtualKeyCode": ord(key),
                }) for key in ("2", "3")))
            else:
                # Controlled lower bound on timing. Both events run in one browser task.
                await page.locator("nav button").evaluate_all("(buttons) => { buttons[1].click(); buttons[2].click(); }")
            await page.wait_for_timeout(660)
            final_view = await page.locator(CURRENT).get_attribute("data-label")
            result = {"input": input_type, "attempt": index + 1, "expected": labels[2], "final_view": final_view,
                      "sequence": await page.evaluate("window.qaViews"), "clicks": await page.evaluate("window.qaClicks")}
            if final_view != labels[2] and not any(r.get("screenshot") and r["input"] == input_type for r in results):
                result["screenshot"] = f"{stem}-{input_type}-navigation-actual.png"
                await page.screenshot(path=folder / result["screenshot"])
            results.append(result)
    return results


async def main():
    folder = Path(os.environ["QA_TARGET_OUTPUT"])
    folder.mkdir(parents=True, exist_ok=True)
    async with async_playwright() as playwright:
        browser = await playwright.chromium.launch(executable_path=os.environ["CHROME_PATH"])
        results = {"commit": os.environ["QA_TARGET_COMMIT"], "chrome": browser.version, "contexts": []}
        for locale in ("en-US", "tr-TR"):
            for size in SIZES:
                result = await check_context(browser, os.environ["E2E_URL"], folder, locale, size)
                results["contexts"].append(result)
                (folder / "targeted-results.json").write_text(json.dumps(results, ensure_ascii=False, indent=2), encoding="utf-8")
                print(locale, size, "focus mismatches", sum(not x["matches_baseline"] for x in result["focus"]),
                      "navigation mismatches", sum(x["final_view"] != x["expected"] for x in
                                                   result.get("rapid_navigation", result.get("navigation_stress", []))),
                      "resize errors", sum(map(len, result.get("resize_page_errors", []))), flush=True)


if __name__ == "__main__":
    asyncio.run(main())
