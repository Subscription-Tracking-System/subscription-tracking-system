#!/usr/bin/env python3
"""End-to-end check of the `docker compose up --build` stack (app + Mailpit) from a clean clone.

Used by .github/workflows/compose-smoke.yml; also runnable by hand after `docker compose up --build -d`.
Only the Python standard library is needed.

    python3 scripts/compose_smoke.py setup   # UI, API, SQLite writes, reset e-mail through Mailpit
    docker compose restart app               # or: docker compose down && docker compose up -d
    python3 scripts/compose_smoke.py verify  # the data written in "setup" is still there

`setup` keeps the account it created in a small state file (default: compose-smoke-state.json), so
`verify` can sign in again after the restart (with an empty JWT_SECRET, old tokens end on restart).
"""
from __future__ import annotations

import argparse
import json
import re
import secrets
import sys
import time
import urllib.error
import urllib.parse
import urllib.request

APP = "http://localhost:8000"
MAILPIT = "http://localhost:8025"


def request(method: str, url: str, body: dict | None = None, token: str | None = None) -> tuple[int, str]:
    data = None if body is None else json.dumps(body).encode()
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Accept", "application/json, text/html")
    req.add_header("Accept-Language", "en-US")
    if data is not None:
        req.add_header("Content-Type", "application/json")
    if token:
        req.add_header("Authorization", f"Bearer {token}")
    try:
        with urllib.request.urlopen(req, timeout=15) as reply:
            return reply.status, reply.read().decode("utf-8", "replace")
    except urllib.error.HTTPError as reply:
        return reply.code, reply.read().decode("utf-8", "replace")


def check(ok: bool, message: str) -> None:
    print(("PASS " if ok else "FAIL ") + message, flush=True)
    if not ok:
        sys.exit(1)


def wait_healthy(app: str, seconds: int = 120) -> None:
    deadline = time.time() + seconds
    while time.time() < deadline:
        try:
            status, body = request("GET", f"{app}/health")
            if status == 200 and json.loads(body).get("status") == "ok":
                return
        except (OSError, ValueError):
            pass
        time.sleep(2)
    check(False, f"/health did not answer ok within {seconds} s")


def sign_in(app: str, email: str, password: str) -> str:
    status, body = request("POST", f"{app}/auth/login", {"email": email, "password": password})
    check(status == 200, f"sign-in works (HTTP {status})")
    return json.loads(body)["token"]


def setup(app: str, mailpit: str, state_file: str) -> None:
    wait_healthy(app)
    check(True, "/health answers ok")

    # Static serving: the built React UI and one of its JavaScript files.
    status, html = request("GET", f"{app}/")
    check(status == 200 and '<div id="root">' in html, f"the web UI is served at / (HTTP {status})")
    assets = re.findall(r'src="(/assets/[^"]+\.js)"', html)
    check(bool(assets), "the page refers to a built JavaScript bundle")
    status, _ = request("GET", f"{app}{assets[0]}")
    check(status == 200, f"{assets[0]} is served (HTTP {status})")

    # API + SQLite: an account and a subscription are written.
    email = f"compose-{secrets.token_hex(4)}@example.com"
    password = "compose smoke " + secrets.token_hex(4)
    status, body = request("POST", f"{app}/auth/register", {"email": email, "password": password})
    check(status == 201, f"sign-up works (HTTP {status})")
    token = json.loads(body)["token"]
    subscription = {"name": "Compose smoke", "price": 99.9, "currency": "TRY", "billingCycle": "MONTHLY",
                    "renewalDate": time.strftime("%Y-%m-%dT00:00:00Z", time.gmtime(time.time() + 5 * 86400)),
                    "category": "VIDEO"}
    status, body = request("POST", f"{app}/subscriptions", subscription, token)
    check(status == 201, f"a subscription is created (HTTP {status})")
    status, body = request("GET", f"{app}/subscriptions", token=token)
    check(status == 200 and [s["name"] for s in json.loads(body)] == ["Compose smoke"], "the subscription is listed")
    status, body = request("GET", f"{app}/dashboard/summary", token=token)
    check(status == 200 and json.loads(body).get("activeSubscriptionsCount") == 1, "the dashboard summary counts it")

    # E-mail: the password reset mail reaches Mailpit with a link to APP_URL.
    status, _ = request("POST", f"{app}/auth/forgot-password", {"email": email})
    check(status == 202, f"forgot password is accepted (HTTP {status})")
    link = None
    deadline = time.time() + 30
    while time.time() < deadline and not link:
        status, body = request("GET", f"{mailpit}/api/v1/search?query=" + urllib.parse.quote(f"to:{email}"))
        messages = json.loads(body).get("messages", []) if status == 200 else []
        if messages:
            status, body = request("GET", f"{mailpit}/api/v1/message/{messages[0]['ID']}")
            found = re.search(r"https?://\S+\?reset=[\w-]+", json.loads(body).get("Text", ""))
            link = found.group(0) if found else None
        else:
            time.sleep(1)
    check(bool(link), "the password reset e-mail arrives in Mailpit with a reset link")
    check(link.startswith(app + "/?reset="), f"the link points at the app ({link.split('?')[0]})")

    with open(state_file, "w", encoding="utf-8") as f:
        json.dump({"email": email, "password": password}, f)


def verify(app: str, state_file: str) -> None:
    with open(state_file, encoding="utf-8") as f:
        state = json.load(f)
    wait_healthy(app)
    check(True, "/health answers ok after the restart")
    token = sign_in(app, state["email"], state["password"])
    status, body = request("GET", f"{app}/subscriptions", token=token)
    check(status == 200 and [s["name"] for s in json.loads(body)] == ["Compose smoke"],
          "the account and subscription are still in SQLite after the restart")


def main() -> None:
    parser = argparse.ArgumentParser(description=__doc__, formatter_class=argparse.RawDescriptionHelpFormatter)
    parser.add_argument("phase", choices=["setup", "verify"])
    parser.add_argument("--app", default=APP)
    parser.add_argument("--mailpit", default=MAILPIT)
    parser.add_argument("--state", default="compose-smoke-state.json")
    args = parser.parse_args()
    if args.phase == "setup":
        setup(args.app.rstrip("/"), args.mailpit.rstrip("/"), args.state)
    else:
        verify(args.app.rstrip("/"), args.state)


if __name__ == "__main__":
    main()
