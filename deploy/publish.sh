#!/usr/bin/env bash
# Build locally and upload dist/ to the server.
# Usage: ./deploy/publish.sh ubuntu@EC2_PUBLIC_IP
# Requires: npm, ssh, rsync (Git Bash on Windows is fine)
set -euo pipefail

TARGET="${1:?Usage: ./deploy/publish.sh user@host}"
ROOT="$(cd "$(dirname "$0")/.." && pwd)"

cd "$ROOT"
if [[ ! -f .env.production ]]; then
  echo "Using .env.production.example (VITE_API_BASE_URL=/api/v1 → Connect via nginx)"
  cp .env.production.example .env.production
fi
echo "Building waitlist-web…"
npm run build

echo "Uploading to ${TARGET}:/var/www/whibe-waitlist/ …"
rsync -avz --delete \
  -e ssh \
  "$ROOT/dist/" \
  "${TARGET}:/var/www/whibe-waitlist/"

echo "Done. Open https://whibe.in (after DNS + certbot)."