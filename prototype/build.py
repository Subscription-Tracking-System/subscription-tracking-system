#!/usr/bin/env python3
"""Inline the shared EN/TR locale files into index.template.html -> index.html (self-contained)."""
import json, pathlib
root = pathlib.Path(__file__).resolve().parent
i18n = root.parent / "src" / "frontend" / "src" / "i18n"
if not i18n.exists():
    raise SystemExit("src/frontend/src/i18n not found. Rebuild only after the frontend scaffold (shared locale files) is in the repository; index.html is already built.")
data = {"en": json.loads((i18n / "en.json").read_text(encoding="utf-8")),
        "tr": json.loads((i18n / "tr.json").read_text(encoding="utf-8"))}
tpl = (root / "index.template.html").read_text(encoding="utf-8")
out = tpl.replace("/*__I18N__*/{}", json.dumps(data, ensure_ascii=False, indent=1))
(root / "index.html").write_text(out, encoding="utf-8")
print("built", root / "index.html", len(out), "bytes")
