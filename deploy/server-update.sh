#!/usr/bin/env bash
# Pull latest main, rebuild, redeploy to /var/www/whibe-waitlist
set -euo pipefail
APP_DIR="${APP_DIR:-$HOME/waitlist-web}"
WEB_ROOT="/var/www/whibe-waitlist"

cd "$APP_DIR"
git fetch origin
git checkout main
git pull --ff-only origin main
npm ci
npm run build
sudo rsync -a --delete dist/ "$WEB_ROOT/"
echo "Updated $(git rev-parse --short HEAD) -> $WEB_ROOT"