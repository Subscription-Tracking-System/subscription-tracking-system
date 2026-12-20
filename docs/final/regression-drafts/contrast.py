"""Supplemental pixel sampling. Original axe findings remain unchanged."""
import csv
import io
import itertools
import json
import os
import re
from pathlib import Path

from PIL import Image
from playwright.sync_api import sync_playwright, expect
import browser_cases as cases

out = Path(os.environ["QA_OUT"])
baseline = Path(__file__).resolve().parents[1] / "evidence/167/07e5d12"
source = Path(os.environ.get("QA_SCANS", out / "scans.json"))
views = {v["view"]: v for v in json.loads(source.read_text())}
assert len(views) == 48
reuse = os.environ.get("QA_REUSE_07") == "1"
if reuse:
    assert os.environ.get("QA_REVISION")==json.loads((baseline/"revision.json").read_text())["revision"]
    assert source.resolve() == (baseline / "scans.json").resolve()
    with (baseline / "samples.csv").open() as f:
        previous = {(r[0], r[1]): r for r in csv.reader(f)}

def lum(rgb):
    def channel(v):
        v /= 255
        return v / 12.92 if v <= .04045 else ((v + .055) / 1.055) ** 2.4
    return .05 + sum(channel(v) * w for v,w in zip(rgb, (.2126,.7152,.0722)))

def measure(el):
    el.scroll_into_view_if_needed(timeout=3000)
    css, opaque, old, disabled = el.evaluate("""e=>{
        let opaque=true;
        for(let x=e;x;x=x.parentElement) if(getComputedStyle(x).opacity!=='1') opaque=false;
        return [getComputedStyle(e).color,opaque,e.getAttribute('style'),e.matches(':disabled')]
    }""")
    if not opaque or not css.startswith('rgb('):
        raise ValueError("translucent foreground")
    fg = tuple(map(int,re.findall(r'\d+',css)))
    def shot():
        return Image.open(io.BytesIO(el.screenshot(animations="disabled",timeout=4000))).convert("RGB")
    orig = shot()
    try:
        el.evaluate("e=>e.style.setProperty('-webkit-text-fill-color','transparent','important')")
        blank = shot()
    finally:
        el.evaluate("(e,s)=>s===null?e.removeAttribute('style'):e.setAttribute('style',s)",old)
    assert orig.size == blank.size
    pixels = [b for a,b in zip(orig.get_flattened_data(),blank.get_flattened_data())
              if max(abs(x-y) for x,y in zip(a,b)) > 30]
    if len(pixels) <= 10:
        raise ValueError("insufficient changed pixels")
    def contrast(bg):
        return max(lum(fg),lum(bg))/min(lum(fg),lum(bg))
    bg = min(set(pixels),key=contrast)
    ratio = contrast(bg)
    return [fg,bg,len(pixels),round(ratio,4),"MEETS" if ratio>=4.5 else "REVIEW",disabled]

def inspect(page, prefix):
    for width,theme,surface in itertools.product([393,768,1366],["light","dark"],["glass","solid"]):
        key = f"{prefix}-{width}-{theme}-{surface}"
        targets = [s for rule,s in views[key]["incomplete"] if rule=="color-contrast"]
        if not reuse and ".ok-text" not in targets:
            targets.append(".ok-text")
        page.set_viewport_size(dict(width=width,height={393:851,768:1024,1366:768}[width]))
        page.evaluate("a=>Object.assign(document.documentElement.dataset,{theme:a[0],glass:a[1]})",[theme,surface])
        page.wait_for_timeout(450)
        for sel in targets:
            if reuse and (key,sel) in previous:
                row = previous[key,sel]
                data = row[5:10]+[""]
                method = "prior automated sample"
            else:
                method = "automated pixel sample"
                try:
                    el=page.locator(sel)
                    assert el.count()==1
                    data=measure(el)
                except Exception as exc:
                    data=["","","","","OPEN",type(exc).__name__]
            if data[4]!="MEETS":
                problems.append((key,sel))
            writer.writerow([key,sel,method,*data])
            file.flush()
        print(key,len(targets),flush=True)
    return "SAMPLED"

problems=[]
with (out/"contrast.csv").open("w",encoding="utf8",newline="") as file, sync_playwright() as pw:
    writer=csv.writer(file,lineterminator="\n")
    writer.writerow("view selector method foreground background changedPixels ratio screen disabledOrError".split())
    browser=pw.chromium.launch()
    api=pw.request.new_context(base_url=cases.origin)
    for lang in ["en-US","tr-TR"]:
        with browser.new_context(**pw.devices["Pixel 5"]) as ctx:
            page=cases.page_for(ctx,cases.account(api),lang)
            cases.dialog(page,lang=="tr-TR").click()
            expect(page.locator(".modal .ok-text")).to_be_visible()
            inspect(page,lang[:2])
        with browser.new_context(**pw.devices["Pixel 5"]) as ctx:
            cases.audit=lambda p,case:inspect(p,"quick-"+lang[:2])
            cases.quick(ctx,api,lang)
    browser.close()
if problems:
    raise SystemExit(f"Review {len(problems)} measurements")
