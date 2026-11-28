#!/usr/bin/env python3
"""
The Classlou betaalservice
==========================

Draait op de VPS achter Nginx (pay.theclasslou.nl) en regelt alles rond de
Cito-betaling via Mollie:

  POST /api/checkout      maakt een Mollie-betaling aan en geeft de checkout-URL terug
  POST /api/webhook       Mollie meldt hier de status; bij 'paid' gaat de aanmelding de deur uit
  GET  /api/status?ref=   status van een betaling (voor de bevestigingspagina)
  GET  /admin             handoff-formulier waar de Mollie API key veilig in gezet wordt
  POST /admin/save        slaat de key op (nooit meer terug te lezen via de API)
  GET  /admin/registraties  overzicht van aanmeldingen, met opnieuw versturen
  GET  /health            gezondheidscheck

De Mollie API key staat alleen in /etc/classlou-pay/config.json (mode 600) en
verlaat de server nooit. Alleen stdlib, geen pip nodig.
"""

from __future__ import annotations

import argparse
import base64
import json
import os
import re
import secrets
import threading
import time
import urllib.error
import urllib.parse
import urllib.request
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer
from pathlib import Path

MOLLIE_BASE = os.environ.get("MOLLIE_API_BASE", "https://api.mollie.com").rstrip("/")
VERSION = "1.0.0"

DEFAULT_CONFIG = {
    "mollie_api_key": "",
    "admin_user": "classlou",
    "admin_password": "",
    "notify_email": "theclasslou@gmail.com",
    "form_endpoint": "https://formsubmit.co/ajax/theclasslou@gmail.com",
    "allowed_origins": [
        "https://www.theclasslou.nl",
        "https://theclasslou.nl",
    ],
    "site_confirm_url": "https://www.theclasslou.nl/cito-bevestiging.html",
    "public_base": "https://pay.theclasslou.nl",
    "amount_value": "150.00",
    "amount_currency": "EUR",
    "description": "Cito-training The Classlou",
    "port": 8484,
}

REF_RE = re.compile(r"^CITO-[A-Z0-9\-]{4,40}$")
MAX_FIELD = 220

_lock = threading.Lock()
_rate: dict[str, list] = {}


# --------------------------------------------------------------------- hulp


def now_iso() -> str:
    return time.strftime("%Y-%m-%dT%H:%M:%SZ", time.gmtime())


def log(msg: str) -> None:
    print(f"[{now_iso()}] {msg}", flush=True)


def normalize_amount(value) -> str:
    """Mollie wil altijd twee decimalen: 150 -> 150.00."""
    try:
        return f"{float(str(value).replace(',', '.')):.2f}"
    except Exception:  # noqa: BLE001
        return DEFAULT_CONFIG["amount_value"]


def clean(value, limit: int = MAX_FIELD) -> str:
    """Velden komen uit de browser: alles naar tekst, regeleindes eruit, lengte begrensd."""
    text = str(value if value is not None else "")
    text = text.replace("\r", " ").replace("\n", " ").strip()
    return text[:limit]


class Config:
    def __init__(self, path: Path):
        self.path = path
        self.data = dict(DEFAULT_CONFIG)
        self.load()

    def load(self) -> None:
        if self.path.exists():
            try:
                stored = json.loads(self.path.read_text())
                if isinstance(stored, dict):
                    self.data.update(stored)
            except Exception as exc:  # noqa: BLE001
                log(f"config onleesbaar ({exc}); standaardwaarden gebruikt")
        if not self.data.get("admin_password"):
            self.data["admin_password"] = secrets.token_urlsafe(18)
            self.save()
        self.data["amount_value"] = normalize_amount(self.data.get("amount_value") or DEFAULT_CONFIG["amount_value"])

    def save(self) -> None:
        self.path.parent.mkdir(parents=True, exist_ok=True)
        tmp = self.path.with_suffix(".tmp")
        tmp.write_text(json.dumps(self.data, indent=2))
        os.chmod(tmp, 0o600)
        tmp.replace(self.path)

    @property
    def configured(self) -> bool:
        return bool(self.data.get("mollie_api_key"))

    @property
    def mode(self) -> str:
        key = str(self.data.get("mollie_api_key", ""))
        if key.startswith("live_"):
            return "live"
        if key.startswith("test_"):
            return "test"
        return "none"


class Store:
    """Aanmeldingen op schijf: niets kwijt als de mail of de browser hapert."""

    def __init__(self, root: Path):
        self.root = root
        self.dir = root / "registrations"
        self.dir.mkdir(parents=True, exist_ok=True)

    def path(self, ref: str) -> Path:
        safe = re.sub(r"[^A-Za-z0-9\-]", "", ref)
        return self.dir / f"{safe}.json"

    def get(self, ref: str) -> dict | None:
        p = self.path(ref)
        if not p.exists():
            return None
        try:
            return json.loads(p.read_text())
        except Exception:  # noqa: BLE001
            return None

    def put(self, ref: str, data: dict) -> None:
        p = self.path(ref)
        with _lock:
            data["updated_at"] = now_iso()
            tmp = p.with_suffix(".tmp")
            tmp.write_text(json.dumps(data, indent=2))
            tmp.replace(p)

    def all(self) -> list[dict]:
        out = []
        for p in sorted(self.dir.glob("*.json")):
            try:
                out.append(json.loads(p.read_text()))
            except Exception:  # noqa: BLE001
                continue
        out.sort(key=lambda r: r.get("created_at", ""), reverse=True)
        return out


# ------------------------------------------------------------------- mollie


def mollie(method: str, path: str, key: str, body: dict | None = None) -> tuple[int, dict]:
    url = f"{MOLLIE_BASE}{path}"
    data = json.dumps(body).encode() if body is not None else None
    req = urllib.request.Request(url, data=data, method=method)
    req.add_header("Authorization", f"Bearer {key}")
    req.add_header("Accept", "application/json")
    if data is not None:
        req.add_header("Content-Type", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            return resp.status, json.loads(resp.read() or b"{}")
    except urllib.error.HTTPError as exc:
        raw = exc.read() or b"{}"
        try:
            return exc.code, json.loads(raw)
        except Exception:  # noqa: BLE001
            return exc.code, {"detail": raw[:400].decode("utf-8", "replace")}
    except Exception as exc:  # noqa: BLE001
        return 0, {"detail": str(exc)}


# ------------------------------------------------------------------- mailen


def send_registration(cfg: Config, reg: dict) -> bool:
    """Zet de aanmelding in de inbox. Precies hetzelfde FormSubmit-formaat als de site."""
    endpoint = str(cfg.data.get("form_endpoint") or "")
    if not endpoint:
        return False
    form = reg.get("form", {})
    paid_note = "Betaling ontvangen via Mollie" if reg.get("status") == "paid" else "Betaling nog niet bevestigd"
    method = reg.get("method_label") or reg.get("method") or ""
    status = f"{paid_note}{f' ({method})' if method and reg.get('status') == 'paid' else ''}"
    body = {
        "_template": "table",
        "_subject": f"CITO-aanmelding {reg.get('reference','')}: {form.get('childFirstName','')} ({form.get('parentName','')}) - {status}",
        "_replyto": form.get("email", ""),
        "_autoresponse": (
            f"Beste {form.get('parentName','')},\n\n"
            f"Bedankt voor uw aanmelding voor de Cito-training van 3 uur, onder referentie {reg.get('reference','')}.\n\n"
            + ("Wij hebben uw betaling ontvangen. Uw plek is definitief gereserveerd; u ontvangt van ons nog de praktische afspraken per e-mail.\n\n"
               if reg.get("status") == "paid" else
               "Let op: uw aanmelding is ontvangen, maar de betaling is nog niet bij ons binnen. Uw plek is gereserveerd zodra wij uw betaling hebben ontvangen.\n\n")
            + "Heeft u vragen? Antwoord gerust op deze e-mail.\n\nHartelijke groet,\nThe Classlou"
        ),
        "Referentie": reg.get("reference", ""),
        "Ouder": form.get("parentName", ""),
        "Email": form.get("email", ""),
        "Telefoon": form.get("phone", ""),
        "Kind": form.get("childFirstName", ""),
        "Groep": form.get("childGroup", ""),
        "Trainingsmoment": reg.get("slot_text", ""),
        "Locatie": reg.get("location", ""),
        "Investering": reg.get("amount_label", ""),
        "Opmerkingen": form.get("comments") or "-",
        "Status": status,
        "Mollie betaling": reg.get("payment_id", ""),
    }
    payload = json.dumps(body).encode()
    req = urllib.request.Request(endpoint, data=payload, method="POST")
    req.add_header("Content-Type", "application/json")
    req.add_header("Accept", "application/json")
    try:
        with urllib.request.urlopen(req, timeout=20) as resp:
            ok = 200 <= resp.status < 300
            log(f"mail {reg.get('reference')} verstuurd: {resp.status}")
            return ok
    except Exception as exc:  # noqa: BLE001
        log(f"mail {reg.get('reference')} mislukt: {exc}")
        return False


def paid_handler(cfg: Config, store: Store, payment: dict) -> None:
    """Betaald volgens Mollie: status bijwerken en de aanmelding versturen."""
    pid = payment.get("id", "")
    ref = ""
    meta = payment.get("metadata") or {}
    if isinstance(meta, dict):
        ref = str(meta.get("reference") or "")
    if not ref:
        for reg in store.all():
            if reg.get("payment_id") == pid:
                ref = reg.get("reference", "")
                break
    if not ref:
        log(f"webhook: geen aanmelding gevonden voor betaling {pid}")
        return
    reg = store.get(ref)
    if not reg:
        log(f"webhook: aanmelding {ref} onbekend")
        return

    reg["status"] = payment.get("status", "paid")
    reg["payment_id"] = pid or reg.get("payment_id", "")
    reg["method"] = payment.get("method") or reg.get("method", "")
    reg["method_label"] = METHOD_LABELS.get(reg["method"], reg["method"])
    reg["paid_at"] = payment.get("paidAt") or now_iso()
    if isinstance(payment.get("amount"), dict):
        reg["amount_actual"] = f"{payment['amount'].get('value','')} {payment['amount'].get('currency','')}".strip()
    store.put(ref, reg)

    if reg["status"] == "paid" and not reg.get("mailed"):
        if send_registration(cfg, reg):
            reg["mailed"] = True
            reg["mailed_at"] = now_iso()
            store.put(ref, reg)


METHOD_LABELS = {
    "ideal": "iDEAL",
    "creditcard": "Creditcard",
    "bancontact": "Bancontact",
}


# ---------------------------------------------------------------- admin html

ADMIN_CSS = """
*{box-sizing:border-box}body{font-family:system-ui,-apple-system,Segoe UI,Roboto,sans-serif;background:#f9fafb;color:#111827;margin:0;padding:32px}
.wrap{max-width:760px;margin:0 auto}
.card{background:#fff;border:1px solid #e5e7eb;border-radius:16px;padding:28px;margin-bottom:20px;box-shadow:0 1px 2px rgba(0,0,0,.04)}
h1{font-size:24px;margin:0 0 6px}h2{font-size:17px;margin:0 0 12px}
p{color:#4b5563;line-height:1.55;margin:6px 0}
label{display:block;font-weight:600;margin:16px 0 6px;font-size:14px}
input,select{width:100%;padding:11px 13px;border:1px solid #d1d5db;border-radius:10px;background:#f9fafb;font-size:15px}
button{margin-top:18px;padding:12px 20px;border:0;border-radius:10px;background:#4f46e5;color:#fff;font-weight:700;font-size:15px;cursor:pointer}
button.sec{background:#fff;color:#4f46e5;border:1px solid #c7d2fe}
.badge{display:inline-block;padding:3px 10px;border-radius:999px;font-size:12px;font-weight:700}
.ok{background:#dcfce7;color:#166534}.warn{background:#ffedd5;color:#9a3412}.bad{background:#fee2e2;color:#991b1b}
table{width:100%;border-collapse:collapse;font-size:14px}th,td{text-align:left;padding:8px 6px;border-bottom:1px solid #f3f4f6}
code{background:#f3f4f6;padding:2px 6px;border-radius:6px;font-size:13px}
.msg{margin-top:14px;padding:12px 14px;border-radius:10px;font-size:15px}
"""


def admin_page(cfg: Config, store: Store, message: str = "", kind: str = "", test_result: str = "") -> str:
    mode = cfg.mode
    badge = {"live": '<span class="badge ok">live key actief</span>',
             "test": '<span class="badge warn">test key actief</span>',
             "none": '<span class="badge bad">nog geen key</span>'}[mode]
    regs = store.all()[:40]
    rows = "".join(
        f"<tr><td><code>{r.get('reference','')}</code></td>"
        f"<td>{r.get('form',{}).get('childFirstName','')}<br><span style='color:#6b7280'>{r.get('form',{}).get('parentName','')}</span></td>"
        f"<td>{'<span class=badge ok>betaald</span>' if r.get('status')=='paid' else '<span class=badge warn>'+str(r.get('status','open'))+'</span>'}</td>"
        f"<td>{'ja' if r.get('mailed') else 'nee'}</td>"
        f"<td>{r.get('created_at','')[:16].replace('T',' ')}</td></tr>"
        for r in regs
    ) or "<tr><td colspan=5 style='color:#6b7280'>Nog geen aanmeldingen.</td></tr>"
    return f"""<!DOCTYPE html><html lang="nl"><head><meta charset="utf-8">
<meta name="viewport" content="width=device-width,initial-scale=1"><title>Classlou betaalservice</title>
<style>{ADMIN_CSS}</style></head><body><div class="wrap">
<h1>The Classlou betaalservice</h1>
<p>Mollie key status: {badge} &nbsp; Prijs: <code>{cfg.data.get('amount_value')} {cfg.data.get('amount_currency')}</code> &nbsp; Meldingen naar: <code>{cfg.data.get('notify_email')}</code></p>
{test_result}
{'' if not message else f'<div class="card"><div class="msg {kind}">{message}</div></div>'}
<div class="card">
<h2>Mollie API key instellen</h2>
<p>Plak hier de API key uit je Mollie dashboard (Developers, API keys). Met een <code>test_</code> key worden betalingen gesimuleerd; met een <code>live_</code> key gaat het om echt geld. De key wordt op deze server opgeslagen in <code>/etc/classlou-pay/config.json</code> (alleen leesbaar voor de service) en is daarna nooit meer via deze pagina op te vragen.</p>
<form method="post" action="/admin/save">
  <label for="key">Mollie API key</label>
  <input id="key" name="key" type="password" placeholder="test_... of live_..." autocomplete="off">
  <label for="notify">E-mailadres voor aanmeldingen</label>
  <input id="notify" name="notify" type="email" value="{cfg.data.get('notify_email','')}">
  <label for="amount">Prijs (EUR)</label>
  <input id="amount" name="amount" type="text" value="{cfg.data.get('amount_value','')}">
  <label for="site">Website die mag aanroepen</label>
  <input id="site" name="site" type="text" value="{', '.join(cfg.data.get('allowed_origins', []))}">
  <button type="submit">Opslaan</button>
</form>
<p style="color:#6b7280;font-size:13px">De key is alleen op deze server bekend. Wil je hem vervangen, plak dan een nieuwe en sla op.</p>
<form method="post" action="/admin/test"><button class="sec" type="submit">Test verbinding met de opgeslagen key</button></form>
</div>
<div class="card">
<h2>Aanmeldingen</h2>
<p>Alles wat via de checkout binnenkwam. Betaald plus mail verstuurd betekent dat de ouder in je inbox zit.</p>
<table><tr><th>Referentie</th><th>Kind / ouder</th><th>Betaling</th><th>Mail</th><th>Aangemaakt</th></tr>{rows}</table>
</div>
<p style="color:#6b7280;font-size:13px">versie {VERSION} &nbsp;|&nbsp; <a href="/health">health</a></p>
</div></body></html>"""


# ----------------------------------------------------------------- handler


class Handler(BaseHTTPRequestHandler):
    server_version = f"ClasslouPay/{VERSION}"
    protocol_version = "HTTP/1.1"
    cfg: Config
    store: Store

    # --- kleine helpers
    def _send(self, code: int, body: bytes, ctype: str, extra: dict | None = None) -> None:
        self.send_response(code)
        self.send_header("Content-Type", ctype)
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        for k, v in (extra or {}).items():
            self.send_header(k, v)
        self.end_headers()
        if self.command != "HEAD":
            self.wfile.write(body)

    def _json(self, code: int, payload: dict, cors: bool = True) -> None:
        extra = {}
        if cors:
            origin = self.headers.get("Origin", "")
            allowed = self.cfg.data.get("allowed_origins", [])
            if origin and origin in allowed:
                extra["Access-Control-Allow-Origin"] = origin
                extra["Vary"] = "Origin"
            elif origin and self.headers.get("Host", "").startswith("127.0.0.1"):
                extra["Access-Control-Allow-Origin"] = origin
        self._send(code, json.dumps(payload).encode(), "application/json", extra)

    def _html(self, code: int, html: str, extra: dict | None = None) -> None:
        self._send(code, html.encode(), "text/html; charset=utf-8", extra)

    def _body(self) -> dict:
        try:
            length = int(self.headers.get("Content-Length") or 0)
        except ValueError:
            return {}
        if length <= 0 or length > 200_000:
            return {}
        raw = self.rfile.read(length)
        ctype = self.headers.get("Content-Type", "")
        try:
            if "application/json" in ctype:
                return json.loads(raw or b"{}")
            parsed = urllib.parse.parse_qs(raw.decode("utf-8", "replace"))
            return {k: v[0] for k, v in parsed.items()}
        except Exception:  # noqa: BLE001
            return {}

    def _admin_ok(self) -> bool:
        header = self.headers.get("Authorization", "")
        if not header.startswith("Basic "):
            return False
        try:
            user, _, pw = base64.b64decode(header[6:]).decode().partition(":")
        except Exception:  # noqa: BLE001
            return False
        good_user = str(self.cfg.data.get("admin_user", ""))
        good_pw = str(self.cfg.data.get("admin_password", ""))
        return secrets.compare_digest(user, good_user) and secrets.compare_digest(pw, good_pw)

    def _need_admin(self) -> bool:
        if self._admin_ok():
            return False
        self._send(401, b"Authenticatie vereist", "text/plain; charset=utf-8",
                   {"WWW-Authenticate": 'Basic realm="Classlou betaalservice"'})
        return True

    def log_message(self, format: str, *args) -> None:  # noqa: A002 - rustiger logboek
        log(f"{self.address_string()} {format % args}")

    # --- CORS
    def do_OPTIONS(self) -> None:  # noqa: N802
        origin = self.headers.get("Origin", "")
        extra = {"Access-Control-Allow-Methods": "POST, GET, OPTIONS",
                 "Access-Control-Allow-Headers": "Content-Type"}
        if origin and origin in self.cfg.data.get("allowed_origins", []):
            extra["Access-Control-Allow-Origin"] = origin
            extra["Vary"] = "Origin"
        self._send(204, b"", "text/plain", extra)

    # --- GET
    def do_GET(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        route = parsed.path.rstrip("/") or "/"

        if route == "/health":
            self._json(200, {"ok": True, "version": VERSION, "configured": self.cfg.configured,
                             "mode": self.cfg.mode, "amount": self.cfg.data.get("amount_value"),
                             "currency": self.cfg.data.get("amount_currency")})
            return

        if route == "/api/status":
            ref = urllib.parse.parse_qs(parsed.query).get("ref", [""])[0]
            if not REF_RE.match(ref or ""):
                self._json(400, {"error": "ongeldige referentie"})
                return
            reg = self.store.get(ref)
            if not reg:
                self._json(404, {"error": "onbekende referentie", "reference": ref})
                return
            self._json(200, {
                "reference": reg.get("reference"),
                "status": reg.get("status", "open"),
                "paid": reg.get("status") == "paid",
                "method": reg.get("method_label") or reg.get("method") or "",
                "mailed": bool(reg.get("mailed")),
                "amount": reg.get("amount_label", ""),
            })
            return

        if route == "/api/methods":
            key = str(self.cfg.data.get("mollie_api_key", ""))
            if not key:
                self._json(503, {"error": "geen key ingesteld"})
                return
            code, data = mollie("GET", "/v2/methods?amount[value]=%s&amount[currency]=%s" % (
                self.cfg.data.get("amount_value"), self.cfg.data.get("amount_currency")), key)
            self._json(200, {"mollie_status": code,
                             "methods": [str(m.get("id")) for m in (data.get("_embedded", {}) or {}).get("methods", [])]
                             if code == 200 else []})
            return

        if route == "/":
            self._html(200, "<!DOCTYPE html><html lang=nl><head><meta charset=utf-8><title>Classlou betaalservice</title>"
                            "</head><body style='font-family:system-ui;padding:40px'><h1>Classlou betaalservice</h1>"
                            "<p>Deze service regelt de Cito-betalingen voor theclasslou.nl.</p>"
                            f"<p>Status: {'geconfigureerd' if self.cfg.configured else 'nog geen Mollie key'} "
                            f"({self.cfg.mode}) - versie {VERSION}</p>"
                            "<p><a href='/admin'>Beheer</a></p></body></html>")
            return

        if route == "/admin":
            if self._need_admin():
                return
            self._html(200, admin_page(self.cfg, self.store))
            return

        if route == "/admin/registraties":
            if self._need_admin():
                return
            self._html(200, admin_page(self.cfg, self.store))
            return

        self._json(404, {"error": "onbekende route"})

    # --- POST
    def do_POST(self) -> None:  # noqa: N802
        parsed = urllib.parse.urlparse(self.path)
        route = parsed.path.rstrip("/") or "/"

        if route == "/api/webhook":
            # Mollie stuurt id=tr_xxx als form-encoded. Wij antwoorden altijd 200,
            # anders blijft Mollie opnieuw proberen.
            body = self._body()
            pid = str(body.get("id") or "")
            if not pid:
                self._json(200, {"ok": True, "ignored": "geen id"})
                return
            key = str(self.cfg.data.get("mollie_api_key", ""))
            if not key:
                log("webhook zonder ingestelde key")
                self._json(200, {"ok": True, "ignored": "geen key"})
                return
            code, payment = mollie("GET", f"/v2/payments/{urllib.parse.quote(pid)}", key)
            if code != 200:
                log(f"webhook: betaling {pid} ophalen mislukt ({code})")
                self._json(200, {"ok": True, "lookup": code})
                return
            try:
                paid_handler(self.cfg, self.store, payment)
            except Exception as exc:  # noqa: BLE001
                log(f"webhook fout bij {pid}: {exc}")
            self._json(200, {"ok": True, "payment": payment.get("status")})
            return

        if route == "/api/checkout":
            self._checkout()
            return

        if route == "/admin/save":
            if self._need_admin():
                return
            self._admin_save()
            return

        if route == "/admin/test":
            if self._need_admin():
                return
            self._html(200, admin_page(self.cfg, self.store, test_result=self._test_key()))
            return

        self._json(404, {"error": "onbekende route"})

    # --- checkout
    def _checkout(self) -> None:
        ip = self.client_address[0]
        now = time.time()
        with _lock:
            hits = [t for t in _rate.get(ip, []) if now - t < 60]
            if len(hits) >= 12:
                self._json(429, {"error": "te veel aanvragen"})
                return
            hits.append(now)
            _rate[ip] = hits

        if not self.cfg.configured:
            self._json(503, {"error": "betaalservice nog niet geconfigureerd"})
            return

        body = self._body()
        ref = clean(body.get("reference"), 40)
        if not REF_RE.match(ref):
            self._json(400, {"error": "ongeldige referentie"})
            return
        form = body.get("form") or {}
        required = ["parentName", "email", "phone", "childFirstName", "childGroup", "slotId"]
        for field in required:
            if not clean(form.get(field)):
                self._json(400, {"error": f"veld ontbreekt: {field}"})
                return
        if "@" not in clean(form.get("email")):
            self._json(400, {"error": "e-mailadres klopt niet"})
            return
        method = clean(body.get("method"), 20).lower()
        if method and method not in METHOD_LABELS:
            self._json(400, {"error": "onbekende betaalmethode"})
            return

        existing = self.store.get(ref)
        if existing and existing.get("checkout_url") and existing.get("status") in ("open", "pending"):
            # zelfde referentie nog een keer: dezelfde betaling hergebruiken, niet dubbel aanrekenen
            self._json(200, {"checkoutUrl": existing["checkout_url"], "reused": True, "reference": ref})
            return

        key = str(self.cfg.data["mollie_api_key"])
        amount = {"currency": self.cfg.data.get("amount_currency", "EUR"),
                  "value": normalize_amount(self.cfg.data.get("amount_value"))}
        desc = f"{self.cfg.data.get('description')} - {clean(form.get('childFirstName'), 40)} ({ref})"
        payload = {
            "amount": amount,
            "description": desc[:255],
            "redirectUrl": f"{self.cfg.data.get('site_confirm_url')}?ref={urllib.parse.quote(ref)}",
            "webhookUrl": f"{self.cfg.data.get('public_base')}/api/webhook",
            "metadata": {"reference": ref},
        }
        if method:
            payload["method"] = method

        code, data = mollie("POST", "/v2/payments", key, payload)
        if code not in (200, 201):
            log(f"checkout mislukt voor {ref}: {code} {str(data)[:200]}")
            self._json(502, {"error": "kon de betaling niet aanmaken", "mollie_status": code})
            return
        links = data.get("_links", {}) or {}
        checkout = (links.get("checkout") or {}).get("href", "")
        if not checkout:
            self._json(502, {"error": "geen checkout-url van Mollie"})
            return

        slot = clean(body.get("slotText"), 80)
        location = clean(body.get("slotLocation"), 80)
        reg = existing or {"reference": ref, "created_at": now_iso()}
        reg.update({
            "reference": ref,
            "status": "open",
            "payment_id": data.get("id", ""),
            "checkout_url": checkout,
            "checkout_created_at": now_iso(),
            "method": method,
            "method_label": METHOD_LABELS.get(method, ""),
            "amount_label": f"EUR {amount['value']}",
            "form": {k: clean(form.get(k)) for k in required + ["comments"]},
            "slot_text": slot,
            "location": location,
        })
        self.store.put(ref, reg)
        log(f"checkout aangemaakt voor {ref} ({data.get('id')})")
        self._json(200, {"checkoutUrl": checkout, "reference": ref, "paymentId": data.get("id", "")})

    # --- admin acties
    def _admin_save(self) -> None:
        body = self._body()
        key = str(body.get("key") or "").strip()
        changed = []
        if key:
            if not (key.startswith("test_") or key.startswith("live_")):
                self._html(400, admin_page(self.cfg, self.store,
                                           "Die key begint niet met test_ of live_. Controleer of je de volledige API key uit Mollie hebt geplakt.",
                                           "msg bad"))
                return
            self.cfg.data["mollie_api_key"] = key
            changed.append(f"mollie key ({'live' if key.startswith('live_') else 'test'})")
        notify = clean(body.get("notify"), 120)
        if notify:
            self.cfg.data["notify_email"] = notify
            changed.append("e-mailadres")
        amount = clean(body.get("amount"), 12).replace(",", ".")
        if re.match(r"^\d+([.,]\d{1,2})?$", amount or ""):
            self.cfg.data["amount_value"] = normalize_amount(amount)
            changed.append(f"prijs {self.cfg.data['amount_value']}")
        site = clean(body.get("site"), 300)
        if site:
            self.cfg.data["allowed_origins"] = [o.strip().rstrip("/") for o in site.split(",") if o.strip()]
            changed.append("toegestane website")
        self.cfg.save()
        result = self._test_key() if key else ""
        msg = "Opgeslagen: " + ", ".join(changed) if changed else "Niets gewijzigd."
        self._html(200, admin_page(self.cfg, self.store, msg, "msg ok", result))

    def _test_key(self) -> str:
        key = str(self.cfg.data.get("mollie_api_key", ""))
        if not key:
            return '<div class="card"><div class="msg bad">Nog geen key opgeslagen.</div></div>'
        amount = f"{self.cfg.data.get('amount_value')} {self.cfg.data.get('amount_currency')}"
        code, data = mollie("GET", "/v2/methods?amount[value]=%s&amount[currency]=%s" % (
            self.cfg.data.get("amount_value"), self.cfg.data.get("amount_currency")), key)
        if code == 200:
            ids = [str(m.get("id")) for m in (data.get("_embedded", {}) or {}).get("methods", [])]
            labels = ", ".join(METHOD_LABELS.get(m, m) for m in ids) or "geen"
            mode = "live" if key.startswith("live_") else "test"
            return (f'<div class="card"><div class="msg ok"><strong>Key werkt ({mode}).</strong> '
                    f'Beschikbaar voor {amount}: {labels}.</div></div>')
        detail = ""
        if isinstance(data, dict):
            detail = str(data.get("detail") or data.get("title") or data.get("error") or "")[:200]
        return (f'<div class="card"><div class="msg bad"><strong>Key werkt niet (HTTP {code}).</strong> '
                f'{detail or "Controleer of de key volledig en actief is."}</div></div>')


def main() -> None:
    parser = argparse.ArgumentParser(description="The Classlou betaalservice")
    parser.add_argument("--config", default="/etc/classlou-pay/config.json")
    parser.add_argument("--state", default="/var/lib/classlou-pay")
    parser.add_argument("--port", type=int, default=None)
    parser.add_argument("--host", default="127.0.0.1")
    args = parser.parse_args()

    cfg = Config(Path(args.config))
    Handler.cfg = cfg
    Handler.store = Store(Path(args.state))
    port = args.port or int(cfg.data.get("port") or 8484)

    server = ThreadingHTTPServer((args.host, port), Handler)
    log(f"betaalservice luistert op {args.host}:{port} | key: {cfg.mode} | prijs {cfg.data.get('amount_value')} {cfg.data.get('amount_currency')}")
    if not cfg.configured:
        log("let op: nog geen Mollie key. Open /admin om hem in te stellen.")
    try:
        server.serve_forever()
    except KeyboardInterrupt:
        pass


if __name__ == "__main__":
    main()
