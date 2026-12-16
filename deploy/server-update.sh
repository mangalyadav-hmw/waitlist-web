#!/usr/bin/env bash
# Pull latest main, rebuild, redeploy to /var/www/whibe-waitlist
set -euo pipefail
APP_DIR="${APP_DIR:-$HOME/whibe/waitlist-web}"
WEB_ROOT="/var/www/whibe-waitlist"

cd "$APP_DIR"
git fetch origin
git checkout main
git pull --ff-only origin main
if [[ ! -f .env.production ]]; then
  cp .env.production.example .env.production
fi
npm ci
npm run build
sudo rsync -a --delete dist/ "$WEB_ROOT/"
if [[ -x deploy/apply-nginx-whibe.sh ]]; then
  sudo bash deploy/apply-nginx-whibe.sh
else
  echo "Tip: run sudo bash deploy/apply-nginx-whibe.sh if https://whibe.in shows API JSON"
fi
echo "Updated $(git rev-parse --short HEAD) -> $WEB_ROOT"