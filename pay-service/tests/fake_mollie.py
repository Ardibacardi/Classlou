#!/usr/bin/env python3
"""Nep-Mollie + nep-FormSubmit om de betaalservice lokaal te testen."""
from __future__ import annotations

import json
import threading
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

PAYMENTS: dict[str, dict] = {}
MAILS: list[dict] = []
_lock = threading.Lock()
counter = {"n": 0}


class Fake(BaseHTTPRequestHandler):
    protocol_version = "HTTP/1.1"

    def _json(self, code: int, payload) -> None:
        body = json.dumps(payload).encode()
        self.send_response(code)
        self.send_header("Content-Type", "application/json")
        self.send_header("Content-Length", str(len(body)))
        self.end_headers()
        self.wfile.write(body)

    def log_message(self, *a) -> None:
        pass

    def _body(self):
        n = int(self.headers.get("Content-Length") or 0)
        raw = self.rfile.read(n) if n else b""
        ctype = self.headers.get("Content-Type", "")
        if "json" in ctype:
            return json.loads(raw or b"{}")
        return {k: v[0] for k, v in urllib.parse.parse_qs(raw.decode()).items()}

    def do_GET(self) -> None:
        path = urllib.parse.urlparse(self.path).path
        if path == "/v2/methods":
            self._json(200, {"count": 3, "_embedded": {"methods": [{"id": "ideal"}, {"id": "creditcard"}, {"id": "bancontact"}]}})
            return
        if path.startswith("/v2/payments/"):
            pid = path.rsplit("/", 1)[-1]
            pay = PAYMENTS.get(pid)
            self._json(200, pay) if pay else self._json(404, {"detail": "not found"})
            return
        if path == "/mails":
            self._json(200, {"mails": MAILS})
            return
        if path == "/payments":
            self._json(200, {"payments": PAYMENTS})
            return
        self._json(404, {"detail": "nope"})

    def do_POST(self) -> None:
        path = urllib.parse.urlparse(self.path).path
        if path == "/v2/payments":
            body = self._body()
            with _lock:
                counter["n"] += 1
                pid = f"tr_fake{counter['n']}"
                PAYMENTS[pid] = {
                    "id": pid,
                    "status": "open",
                    "method": body.get("method"),
                    "amount": body.get("amount"),
                    "metadata": body.get("metadata"),
                    "description": body.get("description"),
                    "redirectUrl": body.get("redirectUrl"),
                    "webhookUrl": body.get("webhookUrl"),
                    # checkout op dezelfde origin als de site, zodat de testpagina
                    # (en sessionStorage) blijft leven voor de terugweg
                    "_links": {"checkout": {"href": f"https://checkout.mollie.test/p/{pid}"}},
                }
            self._json(201, PAYMENTS[pid])
            return
        if path == "/control/status":
            body = self._body()
            pid = body.get("id")
            if pid in PAYMENTS:
                PAYMENTS[pid]["status"] = body.get("status", "failed")
            self._json(200, PAYMENTS.get(pid, {}))
            return
        if path == "/control/pay":
            body = self._body()
            pid = body.get("id")
            if pid in PAYMENTS:
                PAYMENTS[pid]["status"] = "paid"
                PAYMENTS[pid]["paidAt"] = "2026-11-28T23:00:00+00:00"
            self._json(200, PAYMENTS.get(pid, {}))
            return
        if path == "/formsubmit":
            MAILS.append(self._body())
            self._json(200, {"success": "true", "message": "ok"})
            return
        self._json(404, {"detail": "nope"})


if __name__ == "__main__":
    ThreadingHTTPServer(("127.0.0.1", 8599), Fake).serve_forever()
