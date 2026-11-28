#!/usr/bin/env bash
# =============================================================================
#  The Classlou betaalservice - installatie op de VPS
#
#  Draai dit als root op de VPS:
#     curl -fsSL https://raw.githubusercontent.com/Ardibacardi/Classlou/main/pay-service/install.sh | bash
#
#  Wat het doet (idempotent, opnieuw draaien mag):
#   1. python3 installeren als het er nog niet is
#   2. systeemgebruiker classloupay + mappen aanmaken
#   3. classlou_pay.py ophalen uit de repo
#   4. systemd-service installeren en starten op 127.0.0.1:8484
#   5. Nginx server block voor pay.theclasslou.nl
#   6. TLS via certbot (overgeslagen als DNS nog niet naar deze server wijst)
#   7. inloggegevens van het beheerpaneel tonen
# =============================================================================
set -euo pipefail

DOMAIN="${DOMAIN:-pay.theclasslou.nl}"
PORT="${PORT:-8484}"
APP_DIR="/opt/classlou-pay"
CFG_DIR="/etc/classlou-pay"
STATE_DIR="/var/lib/classlou-pay"
SVC_USER="classloupay"
RAW_BASE="${RAW_BASE:-https://raw.githubusercontent.com/Ardibacardi/Classlou/main/pay-service}"
MAIL="${MAIL:-theclasslou@gmail.com}"

say() { printf '\n\033[1;35m== %s\033[0m\n' "$1"; }

if [ "$(id -u)" != "0" ]; then
  echo "Draai dit als root (sudo -i)." >&2
  exit 1
fi

say "1/7 pakketten controleren"
export DEBIAN_FRONTEND=noninteractive
need_apt=0
command -v python3 >/dev/null 2>&1 || need_apt=1
command -v curl >/dev/null 2>&1 || need_apt=1
command -v nginx >/dev/null 2>&1 || need_apt=1
if [ "$need_apt" = "1" ]; then
  apt-get update -qq
  command -v python3 >/dev/null 2>&1 || apt-get install -y -qq python3
  command -v curl >/dev/null 2>&1 || apt-get install -y -qq curl
  command -v nginx >/dev/null 2>&1 || apt-get install -y -qq nginx
fi
command -v certbot >/dev/null 2>&1 || { apt-get update -qq; apt-get install -y -qq certbot python3-certbot-nginx; }
echo "python3: $(python3 -V)"

say "2/7 gebruiker en mappen"
id -u "$SVC_USER" >/dev/null 2>&1 || useradd --system --no-create-home --shell /usr/sbin/nologin "$SVC_USER"
install -d -m 755 -o root -g root "$APP_DIR"
install -d -m 700 -o "$SVC_USER" -g "$SVC_USER" "$CFG_DIR"
install -d -m 700 -o "$SVC_USER" -g "$SVC_USER" "$STATE_DIR"

say "3/7 servicecode ophalen"
curl -fsSL "$RAW_BASE/classlou_pay.py" -o "$APP_DIR/classlou_pay.py"
chmod 644 "$APP_DIR/classlou_pay.py"
python3 -c "import ast,sys; ast.parse(open('$APP_DIR/classlou_pay.py').read())" && echo "syntax ok ($(wc -c < "$APP_DIR/classlou_pay.py") bytes)"

say "4/7 systemd-service"
cat > /etc/systemd/system/classlou-pay.service <<UNIT
[Unit]
Description=The Classlou betaalservice (Mollie)
After=network-online.target
Wants=network-online.target

[Service]
Type=simple
User=$SVC_USER
Group=$SVC_USER
ExecStart=/usr/bin/python3 $APP_DIR/classlou_pay.py --config $CFG_DIR/config.json --state $STATE_DIR --port $PORT --host 127.0.0.1
Restart=always
RestartSec=3
NoNewPrivileges=true
PrivateTmp=true
ProtectSystem=strict
ProtectHome=true
ReadWritePaths=$CFG_DIR $STATE_DIR
AmbientCapabilities=
CapabilityBoundingSet=

[Install]
WantedBy=multi-user.target
UNIT
systemctl daemon-reload
systemctl enable --now classlou-pay >/dev/null
sleep 1
systemctl --no-pager --lines=6 status classlou-pay || true

say "5/7 Nginx server block voor $DOMAIN"
if grep -qE 'include[[:space:]]+/etc/nginx/conf\.d' /etc/nginx/nginx.conf 2>/dev/null; then
  NGINX_FILE="/etc/nginx/conf.d/classlou-pay.conf"
else
  NGINX_FILE="/etc/nginx/sites-available/classlou-pay"
fi
install -d -m 700 /etc/nginx/backups
if [ -f "$NGINX_FILE" ]; then
  cp "$NGINX_FILE" "/etc/nginx/backups/classlou-pay-$(date +%Y%m%d-%H%M%S).conf"
fi
cat > "$NGINX_FILE" <<NGINX
# BEGIN CLASSLOU PAY
server {
    listen 80;
    listen [::]:80;
    server_name $DOMAIN;

    client_max_body_size 2m;

    location / {
        proxy_pass http://127.0.0.1:$PORT;
        proxy_http_version 1.1;
        proxy_set_header Host \$host;
        proxy_set_header X-Real-IP \$remote_addr;
        proxy_set_header X-Forwarded-For \$proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto \$scheme;
        proxy_read_timeout 60s;
    }
}
# END CLASSLOU PAY
NGINX
if [ "${NGINX_FILE#/etc/nginx/sites-available}" != "$NGINX_FILE" ]; then
  ln -sf "$NGINX_FILE" /etc/nginx/sites-enabled/classlou-pay
fi
nginx -t
systemctl reload nginx

say "6/7 TLS"
PUBIP="$(curl -4 -s --max-time 8 https://api.ipify.org || true)"
RESOLVED="$(getent ahostsv4 "$DOMAIN" | awk '{print $1}' | head -n1 || true)"
echo "server-ip: ${PUBIP:-onbekend} | $DOMAIN wijst naar: ${RESOLVED:-nog niets}"

# Staat er al een ander blok dat deze naam claimt? Dan wint het eerste blok en
# komt de bezoeker op die andere app uit in plaats van op de betaalservice.
CLAIMS="$(nginx -T 2>/dev/null | grep -c "server_name .*\b$DOMAIN\b" || true)"
[ "${CLAIMS:-0}" -gt 1 ] && echo "Let op: $DOMAIN staat in $CLAIMS nginx-blokken. Verwijder het blok dat deze naam niet hoort te hebben."

if [ -n "$RESOLVED" ] && [ "$RESOLVED" = "$PUBIP" ]; then
  for poging in 1 2; do
    if certbot --nginx -d "$DOMAIN" --non-interactive --agree-tos -m "$MAIL" --redirect --keep-until-expiring; then
      break
    fi
    echo "certbot lukte niet (poging $poging); 10 seconden wachten en nog een keer."
    sleep 10
  done
  if curl -fsS --max-time 10 "https://$DOMAIN/health"; then
    echo
    echo "TLS staat: https://$DOMAIN/health antwoordt."
  else
    echo "Let op: https://$DOMAIN/health antwoordt nog niet."
    echo "Draai los:  certbot --nginx -d $DOMAIN --redirect"
    echo "En controleer:  nginx -T | grep -n \"server_name\""
  fi
else
  echo "Overgeslagen: $DOMAIN wijst nog niet naar deze server."
  echo "Zet eerst een A-record: $DOMAIN -> ${PUBIP:-<server-ip>} (DNS only, niet via een proxy),"
  echo "en draai daarna dit script nog een keer."
fi

say "7/7 beheerpaneel"
ADMIN_PW="$(python3 -c "import json;print(json.load(open('$CFG_DIR/config.json'))['admin_password'])" 2>/dev/null || echo '')"
ADMIN_USER="$(python3 -c "import json;print(json.load(open('$CFG_DIR/config.json')).get('admin_user','classlou'))" 2>/dev/null || echo classlou)"
{
  echo "URL:      https://$DOMAIN/admin"
  echo "gebruiker: $ADMIN_USER"
  echo "wachtwoord: $ADMIN_PW"
} > "$CFG_DIR/admin-credentials.txt"
chmod 600 "$CFG_DIR/admin-credentials.txt"

echo
echo "Beheerpaneel:  https://$DOMAIN/admin"
echo "Gebruiker:     $ADMIN_USER"
echo "Wachtwoord:    $ADMIN_PW   (ook opgeslagen in $CFG_DIR/admin-credentials.txt)"
echo
echo "Gezondheid:    curl -s https://$DOMAIN/health"
echo "Lokaal:        curl -s http://127.0.0.1:$PORT/health"
echo
echo "Open het beheerpaneel en plak daar je Mollie API key (test of live)."
echo "Daarna is de betaalknop op de site meteen bruikbaar."
