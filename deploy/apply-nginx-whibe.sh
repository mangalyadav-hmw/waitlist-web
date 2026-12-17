#!/usr/bin/env bash
# Install nginx vhost: SPA at /, Connect only under /api/
# Fixes https://whibe.in showing Connect JSON: {"message":"Cannot GET /"}
set -euo pipefail

WEB_ROOT="/var/www/whibe-waitlist"
TARGET="/etc/nginx/sites-available/whibe.in"
SERVER_NAMES="${SERVER_NAMES:-whibe.in www.whibe.in}"
PUBLIC_IP="${PUBLIC_IP:-16.4.9.151}"
CERT_NAME="${CERT_NAME:-whibe.in}"

shared_locations() {
  cat <<'NGINX'
    location /api/ {
        proxy_pass http://127.0.0.1:3000;
        proxy_http_version 1.1;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }

    location ~* \.(js|css|png|jpg|jpeg|gif|svg|ico|webp|woff2?)$ {
        expires 7d;
        add_header Cache-Control "public, immutable";
        try_files $uri =404;
    }

    gzip on;
    gzip_types text/css application/javascript application/json image/svg+xml;
    gzip_min_length 256;
NGINX
}

if [[ ! -f "$WEB_ROOT/index.html" ]]; then
  echo "Missing $WEB_ROOT/index.html" >&2
  echo "  sudo mkdir -p $WEB_ROOT" >&2
  echo "  npm run build && sudo rsync -a --delete dist/ $WEB_ROOT/" >&2
  exit 1
fi

TMP="$(mktemp)"
trap 'rm -f "$TMP"' EXIT

if [[ -f "/etc/letsencrypt/live/${CERT_NAME}/fullchain.pem" ]]; then
  cat >"$TMP" <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name ${SERVER_NAMES} ${PUBLIC_IP};

    location /.well-known/acme-challenge/ {
        root /var/www/html;
    }

    location / {
        return 301 https://\$host\$request_uri;
    }
}

server {
    listen 443 ssl http2;
    listen [::]:443 ssl http2;
    server_name ${SERVER_NAMES};

    ssl_certificate /etc/letsencrypt/live/${CERT_NAME}/fullchain.pem;
    ssl_certificate_key /etc/letsencrypt/live/${CERT_NAME}/privkey.pem;
    include /etc/letsencrypt/options-ssl-nginx.conf;
    ssl_dhparam /etc/letsencrypt/ssl-dhparams.pem;

    root ${WEB_ROOT};
    index index.html;

NGINX
  shared_locations >>"$TMP"
  echo "}" >>"$TMP"
else
  cat >"$TMP" <<NGINX
server {
    listen 80;
    listen [::]:80;
    server_name ${SERVER_NAMES} ${PUBLIC_IP};

    root ${WEB_ROOT};
    index index.html;

NGINX
  shared_locations >>"$TMP"
  echo "}" >>"$TMP"
fi

if [[ -f "$TARGET" ]]; then
  sudo cp "$TARGET" "${TARGET}.bak.$(date +%Y%m%d%H%M%S)"
fi

sudo cp "$TMP" "$TARGET"
sudo ln -sf "$TARGET" /etc/nginx/sites-enabled/whibe.in
sudo rm -f /etc/nginx/sites-enabled/default

# Another site proxying / → Connect steals HTTPS if it also matches whibe.in
for f in /etc/nginx/sites-enabled/*; do
  [[ -f "$f" ]] || continue
  [[ "$(basename "$f")" == "whibe.in" ]] && continue
  if grep -qE 'server_name.*whibe\.in|server_name.*_' "$f" 2>/dev/null && \
     grep -q 'proxy_pass.*127\.0\.0\.1:3000' "$f" 2>/dev/null && \
     grep -qE 'location / \{|location /{' "$f" 2>/dev/null; then
    echo "WARNING: $f may still proxy / to Connect. Disable it if whibe.in keeps returning API JSON." >&2
  fi
done

sudo nginx -t
sudo systemctl reload nginx
echo "Nginx OK: static waitlist at /, API at /api/ → :3000"