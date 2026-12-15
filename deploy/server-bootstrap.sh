#!/usr/bin/env bash
# Run ON the Ubuntu server (first time). Usage:
#   curl -sO ... OR scp deploy/server-bootstrap.sh ubuntu@YOUR_HOST:~
#   chmod +x server-bootstrap.sh && ./server-bootstrap.sh
set -euo pipefail

sudo apt-get update
sudo apt-get install -y nginx certbot python3-certbot-nginx

sudo mkdir -p /var/www/whibe-waitlist
sudo chown -R "$USER:www-data" /var/www/whibe-waitlist
sudo chmod -R g+w /var/www/whibe-waitlist

SCRIPT_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
if [[ -f "$SCRIPT_DIR/nginx-whibe.in.conf" ]]; then
  sudo cp "$SCRIPT_DIR/nginx-whibe.in.conf" /etc/nginx/sites-available/whibe.in
else
  echo "Place nginx-whibe.in.conf next to this script, or copy deploy/nginx-whibe.in.conf manually."
  exit 1
fi

sudo ln -sf /etc/nginx/sites-available/whibe.in /etc/nginx/sites-enabled/whibe.in
sudo rm -f /etc/nginx/sites-enabled/default

sudo nginx -t
sudo systemctl enable nginx
sudo systemctl reload nginx

echo ""
echo "Bootstrap done. Next:"
echo "  1) Point whibe.in and www.whibe.in A records to this server's PUBLIC IP"
echo "  2) Upload site: ./deploy/publish.sh ubuntu@YOUR_PUBLIC_IP"
echo "  3) HTTPS: sudo certbot --nginx -d whibe.in -d www.whibe.in --redirect"