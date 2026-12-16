#!/usr/bin/env bash
# Clone waitlist-web on Ubuntu, build, and serve with nginx (whibe.in).
# Run on the server as ubuntu (will use sudo for nginx/www).
#
# Private repo: set ONE of these before running:
#   export GITHUB_TOKEN=ghp_xxxx   # classic PAT with repo scope
#   export GIT_SSH_COMMAND="ssh -i ~/.ssh/id_ed25519_github"
#
# Usage:
#   curl -fsSL ... OR git clone first, then:
#   cd waitlist-web && chmod +x deploy/server-clone-setup.sh && ./deploy/server-clone-setup.sh
set -euo pipefail

REPO_URL="${REPO_URL:-https://github.com/mangalyadav-hmw/waitlist-web.git}"
APP_DIR="${APP_DIR:-$HOME/whibe/waitlist-web}"
WEB_ROOT="/var/www/whibe-waitlist"
NODE_MAJOR="${NODE_MAJOR:-22}"

echo "==> System packages"
sudo apt-get update
sudo apt-get install -y git nginx curl ca-certificates

if ! command -v node >/dev/null 2>&1 || [[ "$(node -p process.versions.node.split('.')[0])" -lt "$NODE_MAJOR" ]]; then
  echo "==> Node.js ${NODE_MAJOR}.x"
  curl -fsSL "https://deb.nodesource.com/setup_${NODE_MAJOR}.x" | sudo -E bash -
  sudo apt-get install -y nodejs
fi

node -v
npm -v

if [[ ! -d "$APP_DIR/.git" ]]; then
  echo "==> Clone $REPO_URL"
  if [[ -n "${GITHUB_TOKEN:-}" ]]; then
    git clone "https://${GITHUB_TOKEN}@github.com/mangalyadav-hmw/waitlist-web.git" "$APP_DIR"
  else
    git clone "$REPO_URL" "$APP_DIR"
  fi
fi

cd "$APP_DIR"

if [[ ! -f .env.production ]]; then
  echo "==> Create .env.production (waitlist → Connect via nginx /api proxy)"
  cp .env.production.example .env.production
fi

echo "==> npm install & build"
npm ci
npm run build

echo "==> Install static files to $WEB_ROOT"
sudo mkdir -p "$WEB_ROOT"
sudo rsync -a --delete dist/ "$WEB_ROOT/"
sudo chown -R "$USER:www-data" "$WEB_ROOT"

echo "==> Nginx site (static SPA + /api → Connect :3000)"
if [[ "${WAITLIST_DEPLOY:-ip}" == "whibe.in" ]]; then
  sudo cp deploy/nginx-whibe.in.conf /etc/nginx/sites-available/whibe.in
  sudo ln -sf /etc/nginx/sites-available/whibe.in /etc/nginx/sites-enabled/whibe.in
else
  sudo cp deploy/nginx-waitlist-api-proxy.conf /etc/nginx/sites-available/waitlist
  sudo ln -sf /etc/nginx/sites-available/waitlist /etc/nginx/sites-enabled/waitlist
fi
sudo rm -f /etc/nginx/sites-enabled/default
sudo nginx -t
sudo systemctl enable nginx
sudo systemctl reload nginx

echo ""
echo "Done. Site files are in $WEB_ROOT"
echo "Next: point whibe.in DNS here, then:"
echo "  sudo apt-get install -y certbot python3-certbot-nginx"
echo "  sudo certbot --nginx -d whibe.in -d www.whibe.in --redirect"