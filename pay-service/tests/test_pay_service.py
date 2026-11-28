#!/usr/bin/env python3
"""Doorloopt de hele betaalservice tegen de nep-Mollie: health, admin, key opslaan, checkout, webhook, mail."""
import base64, json, os, shutil, subprocess, sys, time, urllib.error, urllib.request

HERE = os.path.dirname(os.path.abspath(__file__))
CFG = os.path.join(HERE, "test-cfg.json")
STATE = os.path.join(HERE, "test-state")
SERVICE = os.path.abspath(os.path.join(HERE, "..", "classlou_pay.py"))
BASE = "http://127.0.0.1:8485"
FAKE = "http://127.0.0.1:8599"
PROCS = []


def req(method, url, body=None, headers=None, expect=None):
    data = json.dumps(body).encode() if body is not None else None
    r = urllib.request.Request(url, data=data, method=method)
    if body is not None:
        r.add_header("Content-Type", "application/json")
    for k, v in (headers or {}).items():
        r.add_header(k, v)
    try:
        with urllib.request.urlopen(r, timeout=15) as resp:
            raw = resp.read()
            code = resp.status
            hdrs = dict(resp.headers)
    except urllib.error.HTTPError as e:
        raw = e.read(); code = e.code; hdrs = dict(e.headers)
    try:
        payload = json.loads(raw or b"{}")
    except Exception:
        payload = raw.decode("utf-8", "replace")
    if expect is not None:
        assert code == expect, f"{method} {url} -> {code} (verwacht {expect}): {str(payload)[:200]}"
    return code, payload, hdrs


def start(cmd, env=None):
    p = subprocess.Popen(cmd, stdout=open(f"/tmp/{os.path.basename(cmd[1])}.log", "a"), stderr=subprocess.STDOUT, env=env)
    PROCS.append(p)
    return p


def port_busy(port):
    import socket
    s = socket.socket()
    try:
        s.connect(("127.0.0.1", port))
        return True
    except Exception:
        return False
    finally:
        s.close()


def main():
    os.chdir(HERE)
    for p in (8599, 8485):
        if port_busy(p):
            raise SystemExit(f"poort {p} is al in gebruik; stop eerst het proces dat daar luistert")
    shutil.rmtree(STATE, ignore_errors=True)
    if os.path.exists(CFG):
        os.remove(CFG)

    start(["python3", os.path.join(HERE, "fake_mollie.py")])
    time.sleep(1)
    env = dict(os.environ, MOLLIE_API_BASE=FAKE)
    start(["python3", SERVICE, "--config", CFG, "--state", STATE, "--port", "8485", "--host", "127.0.0.1"], env)
    time.sleep(1.5)

    ok = []

    # 1. health: nog geen key
    code, h, _ = req("GET", f"{BASE}/health", expect=200)
    assert h["configured"] is False and h["mode"] == "none", h
    ok.append("health zonder key")

    # 2. admin vraagt auth
    code, _, hdrs = req("GET", f"{BASE}/admin")
    assert code == 401 and "Basic" in hdrs.get("WWW-Authenticate", ""), (code, hdrs)
    cfg = json.load(open(CFG))
    auth = {"Authorization": "Basic " + base64.b64encode(f"{cfg['admin_user']}:{cfg['admin_password']}".encode()).decode()}
    code, body, _ = req("GET", f"{BASE}/admin", headers=auth, expect=200)
    assert "Mollie API key instellen" in body, body[:200]
    ok.append("admin met auth")

    # 2b. CORS: alleen eigen site mag
    code, _, hdrs = req("OPTIONS", f"{BASE}/api/checkout", headers={"Origin": "https://www.theclasslou.nl",
                                                                   "Access-Control-Request-Method": "POST"})
    assert hdrs.get("Access-Control-Allow-Origin") == "https://www.theclasslou.nl", hdrs
    code, _, hdrs = req("OPTIONS", f"{BASE}/api/checkout", headers={"Origin": "https://kwaad.example",
                                                                    "Access-Control-Request-Method": "POST"})
    assert not hdrs.get("Access-Control-Allow-Origin"), hdrs
    ok.append("CORS alleen eigen domein")

    # 3. slechte key wordt geweigerd
    code, body, _ = req("POST", f"{BASE}/admin/save", {"key": "geen_mollie_key"}, headers=auth)
    assert code == 400 and "begint niet met test_ of live_" in body, (code, body[:200])
    ok.append("ongeldige key geweigerd")

    # 4. key opslaan + test
    code, body, _ = req("POST", f"{BASE}/admin/save", {"key": "test_abcdefghijklmnopqrstuvwxyz0123456789",
                                                       "notify": "theclasslou@gmail.com", "amount": "150"},
                        headers=auth, expect=200)
    assert "Key werkt (test)" in body and "iDEAL" in body and "Bancontact" in body, body[:400]
    stored = json.load(open(CFG))
    assert stored["mollie_api_key"].startswith("test_"), stored
    assert oct(os.stat(CFG).st_mode)[-3:] == "600", oct(os.stat(CFG).st_mode)
    ok.append("key opgeslagen, 600, verbinding getest")

    # 5. checkout zonder key in de site-config (form_endpoint op de nep-service)
    cfg = json.load(open(CFG)); cfg["form_endpoint"] = f"{FAKE}/formsubmit"; json.dump(cfg, open(CFG, "w"))
    os.chmod(CFG, 0o600)
    # service opnieuw starten zodat de nieuwe config gelezen wordt
    PROCS[-1].terminate(); time.sleep(0.6)
    start(["python3", SERVICE, "--config", CFG, "--state", STATE, "--port", "8485", "--host", "127.0.0.1"], env)
    time.sleep(1.2)

    ref = "CITO-20261128-ABCD"
    order = {"reference": ref, "method": "ideal",
             "form": {"parentName": "Sanne de Vries", "email": "sanne@example.com", "phone": "06 12345678",
                      "childFirstName": "Emma", "childGroup": "Groep 7", "slotId": "zo-13dec-1315",
                      "comments": "Moeite met rekenen"},
             "slotText": "Zondag 13 december 2026, 13:15 - 16:15", "slotLocation": "Fysiek, Amsterdam Noord"}
    code, body, _ = req("POST", f"{BASE}/api/checkout", order, expect=200)
    assert body.get("checkoutUrl", "").startswith("https://"), body
    assert body["paymentId"].startswith("tr_fake"), body
    url = body["checkoutUrl"]
    ok.append(f"checkout aangemaakt -> {url}")

    # 5b. zelfde referentie nog eens: dezelfde betaling, niet dubbel
    code, again, _ = req("POST", f"{BASE}/api/checkout", order, expect=200)
    assert again.get("reused") is True and again["checkoutUrl"] == url, again
    payments = req("GET", f"{FAKE}/payments", expect=200)[1]["payments"]
    assert len(payments) == 1, f"dubbele betaling aangemaakt: {len(payments)}"
    pid = body["paymentId"]
    assert payments[pid]["amount"]["value"] == "150.00", payments[pid]["amount"]
    assert payments[pid]["redirectUrl"].endswith(f"cito-bevestiging.html?ref={ref}"), payments[pid]["redirectUrl"]
    assert payments[pid]["webhookUrl"].endswith("/api/webhook"), payments[pid]["webhookUrl"]
    assert payments[pid]["metadata"] == {"reference": ref}, payments[pid]
    ok.append("tweede klik hergebruikt dezelfde betaling, bedrag 150.00 vast uit config")

    # 5c. ongeldige invoer
    code, body, _ = req("POST", f"{BASE}/api/checkout", {**order, "reference": "HACK-1"})
    assert code == 400, (code, body)
    code, body, _ = req("POST", f"{BASE}/api/checkout", {**order, "form": {**order["form"], "email": "geen-mail"}})
    assert code == 400, (code, body)
    ok.append("ongeldige referentie en e-mail geweigerd")

    # 6. status is open, mail is nog niet verstuurd
    code, st, _ = req("GET", f"{BASE}/api/status?ref={ref}", expect=200)
    assert st["status"] == "open" and st["mailed"] is False and st["paid"] is False, st
    code, st2, _ = req("GET", f"{BASE}/api/status?ref=CITO-9999-ZZZZ")
    assert code == 404, (code, st2)
    ok.append("status open, onbekende referentie 404")

    # 7. betaling mislukt -> geen mail
    req("POST", f"{FAKE}/control/pay", {"id": pid})  # fake zet op paid; webhook leest de status bij Mollie
    code, body, _ = req("POST", f"{BASE}/api/webhook", {"id": pid}, expect=200)
    assert body["payment"] == "paid", body
    mails = req("GET", f"{FAKE}/mails", expect=200)[1]["mails"]
    assert len(mails) == 1, mails
    mail = mails[0]
    assert mail["Status"].startswith("Betaling ontvangen via Mollie"), mail["Status"]
    assert mail["Referentie"] == ref and mail["Kind"] == "Emma" and mail["Telefoon"] == "06 12345678", mail
    assert mail["Investering"] == "EUR 150.00" and mail["Trainingsmoment"].startswith("Zondag 13 december"), mail
    assert mail["_subject"].endswith("- Betaling ontvangen via Mollie (iDEAL)"), mail["_subject"]
    assert "Wij hebben uw betaling ontvangen" in mail["_autoresponse"], mail["_autoresponse"][:200]
    ok.append("webhook betaald -> aanmelding in de inbox met Mollie-methode")

    # 8. webhook nog een keer: geen tweede mail
    req("POST", f"{BASE}/api/webhook", {"id": pid}, expect=200)
    req("POST", f"{BASE}/api/webhook", {"id": pid}, expect=200)
    mails = req("GET", f"{FAKE}/mails", expect=200)[1]["mails"]
    assert len(mails) == 1, f"dubbele mail: {len(mails)}"
    code, st, _ = req("GET", f"{BASE}/api/status?ref={ref}", expect=200)
    assert st["paid"] is True and st["mailed"] is True and st["method"] == "iDEAL", st
    ok.append("herhaalde webhook stuurt geen tweede mail")

    # 8b. mislukte betaling: geen mail, status niet betaald
    ref2 = "CITO-20261128-WXYZ"
    order2 = {**order, "reference": ref2, "method": "creditcard"}
    code, body2, _ = req("POST", f"{BASE}/api/checkout", order2, expect=200)
    pid2 = body2["paymentId"]
    req("POST", f"{FAKE}/control/status", {"id": pid2, "status": "failed"})
    code, wh, _ = req("POST", f"{BASE}/api/webhook", {"id": pid2}, expect=200)
    assert wh["payment"] == "failed", wh
    mails = req("GET", f"{FAKE}/mails", expect=200)[1]["mails"]
    assert len(mails) == 1, f"mislukte betaling stuurde toch een mail: {len(mails)}"
    code, st, _ = req("GET", f"{BASE}/api/status?ref={ref2}", expect=200)
    assert st["status"] == "failed" and st["mailed"] is False, st
    ok.append("mislukte betaling: geen mail, status failed")

    # 9. webhook zonder id en onbekende id blijven 200 (Mollie mag niet blijven proberen)
    req("POST", f"{BASE}/api/webhook", {}, expect=200)
    req("POST", f"{BASE}/api/webhook", {"id": "tr_onbekend"}, expect=200)
    ok.append("rommel-webhooks blijven 200")

    # 10. admin toont de aanmelding als betaald en gemaild
    code, body, _ = req("GET", f"{BASE}/admin", headers=auth, expect=200)
    assert "betaald" in body and ref in body, body[:300]
    ok.append("admin toont de aanmelding")

    for line in ok:
        print("OK  " + line)
    print("\nalle stappen geslaagd")


if __name__ == "__main__":
    try:
        main()
    finally:
        for p in PROCS:
            p.terminate()
