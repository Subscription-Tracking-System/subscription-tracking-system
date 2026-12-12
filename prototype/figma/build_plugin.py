#!/usr/bin/env python3
"""Regenerate plugin/code.js from plugin/code.template.js + hotspots.json (run after prototype_check.py)."""
import json, pathlib
here = pathlib.Path(__file__).resolve().parent
hot = json.loads((here / "hotspots.json").read_text(encoding="utf-8"))
tpl = (here / "plugin" / "code.template.js").read_text(encoding="utf-8")
out = tpl.replace("/*__HOTSPOTS__*/{}", json.dumps(hot, ensure_ascii=False, separators=(",", ":")))
(here / "plugin" / "code.js").write_text(out, encoding="utf-8", newline="\n")
print("built plugin/code.js", len(out), "bytes")
