# The Classlou betaalservice

Klein servicetje dat de Cito-betalingen van theclasslou.nl via Mollie afhandelt.
De site is statisch (GitHub Pages), dus de Mollie API key mag daar nooit staan.
Deze service draait daarom op de VPS, houdt de key server-side en ontvangt de
webhook van Mollie.

## Wat het doet

1. De bezoeker vult het formulier in op `/cito.html` en komt op `/cito-betalen.html`.
2. Die pagina vraagt via `POST /api/checkout` een betaling aan en stuurt de
   bezoeker naar de checkout van Mollie (iDEAL, creditcard of Bancontact).
3. Mollie meldt de status op `POST /api/webhook`. Alleen bij `paid` gaat de
   aanmelding naar het opgegeven e-mailadres. Nooit betalen betekent dus nooit
   een aanmelding in de inbox.
4. Na de betaling komt de bezoeker terug op `/cito-bevestiging.html?ref=...`.
   Die pagina vraagt `GET /api/status?ref=...` en vuurt bij `paid` het
   Meta-Purchase-event.
5. Lukt de checkout niet (service plat, key ontbreekt), dan valt de site terug
   op de oude ING-link plus de handmatige "Ik heb betaald"-route. Er gaat dan
   geen betaalde klant verloren.

## Installeren op de VPS

Draai als root op de server (Hostinger terminal):

```bash
curl -fsSL https://raw.githubusercontent.com/Ardibacardi/Classlou/main/pay-service/install.sh | bash
```

Het script doet alles: python3, systeemgebruiker `classloupay`, systemd-service
op `127.0.0.1:8484`, een Nginx server block voor `pay.theclasslou.nl` en TLS via
certbot. Opnieuw draaien mag; het is idempotent.

Voorwaarde: een A-record `pay.theclasslou.nl` naar het IP van de VPS, zonder
proxy (DNS only), anders kan certbot de HTTP-challenge niet uitvoeren. Wijst de
DNS er nog niet naar, dan slaat het script TLS over en zegt het dat.

## De Mollie key instellen (handoff)

Open `https://pay.theclasslou.nl/admin`. Gebruiker en wachtwoord staan in
`/etc/classlou-pay/admin-credentials.txt` op de server (ook geprint aan het eind
van de installatie).

Plak daar de API key uit het Mollie dashboard (Developers, API keys). Met
`test_` worden betalingen gesimuleerd, met `live_` gaat het om echt geld.
De key wordt opgeslagen in `/etc/classlou-pay/config.json` met modus 600 en is
daarna nooit meer via de pagina of een API op te vragen. De knop
"Test verbinding" laat zien of de key werkt en welke methodes beschikbaar zijn.

Op dezelfde pagina staat het overzicht van alle aanmeldingen: betaald ja of nee,
mail verstuurd ja of nee. Versturen mislukt? Dan blijft de aanmelding staan en
kun je hem handmatig overnemen.

## Endpoints

| Route | Doel |
|---|---|
| `POST /api/checkout` | Mollie-betaling aanmaken, geeft `checkoutUrl` |
| `POST /api/webhook` | Mollie-status; bij `paid` gaat de aanmelding de deur uit |
| `GET /api/status?ref=` | status van een betaling voor de bevestigingspagina |
| `GET /health` | gezondheidscheck, toont of er een key staat en in welke modus |
| `GET /admin` | beheer, met Basic auth |

Beveiliging: de service luistert alleen op `127.0.0.1`, dus bereikbaar via Nginx
met TLS. CORS staat alleen open voor de eigen domeinen. `/admin` vraagt Basic
auth. `/api/checkout` is begrensd op 12 aanvragen per minuut per IP, en de prijs
komt uit de serverconfig, niet uit de browser.

## Als een andere app op het adres antwoordt

Staat er al een andere site op de server die op poort 443 als default staat
(hier: `adfactory.konohagakure.tech`), dan landt elke hostnaam zonder eigen
TLS-blok bij die app. Je ziet dan de login van die app, met een
certificaatwaarschuwing, ook al draait deze service al netjes op poort 80.

Oorzaak: het TLS-blok voor `pay.theclasslou.nl` bestaat nog niet, meestal omdat
certbot bij de eerste installatie nog niet kon (DNS wees toen nog niet naar de
server). Oplossing:

```bash
certbot --nginx -d pay.theclasslou.nl --redirect
curl -s https://pay.theclasslou.nl/health
```

Of gewoon `install.sh` nog een keer draaien; die probeert certbot opnieuw en
controleert daarna zelf of `https://pay.theclasslou.nl/health` antwoordt. Krijg
je de melding dat de naam in meerdere nginx-blokken staat, verwijder dan het
blok dat deze hostnaam niet hoort te hebben.

## Lokaal testen

```bash
cd pay-service
python3 tests/test_pay_service.py
```

Dat start een nep-Mollie plus een nep-FormSubmit, draait de hele keten door
(health, admin, key opslaan, checkout, webhook, mail, idempotentie, mislukte
betaling) en print per stap OK. Er gaat geen echte mail of betaling uit.

Voor handmatig spelen: zie de twee `python3`-regels in `tests/test_pay_service.py`;
de service accepteert `--config`, `--state`, `--port` en `--host`, en de
omgevingsvariabele `MOLLIE_API_BASE` om naar de nep-Mollie te wijzen.

## Bestanden

- `classlou_pay.py` - de service (alleen Python stdlib, geen pip)
- `install.sh` - installatie op de VPS
- `tests/fake_mollie.py` - nep-Mollie en nep-FormSubmit
- `tests/test_pay_service.py` - doorlooptest van de hele keten
