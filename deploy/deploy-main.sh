#!/usr/bin/env bash
# Deploy the latest main to whibe.in from Git Bash, with analytics enabled.
# - Makes sure the server's .env.production has the analytics settings (once; it is not in git).
# - Pulls main on the server, builds, publishes to /var/www/whibe-waitlist (deploy/server-update.sh).
# - Checks the live page contains Google Tag Manager.
#
# Usage (Git Bash, from the repo folder):
#   bash deploy/deploy-main.sh                       # uses ubuntu@15.252.233.55
#   bash deploy/deploy-main.sh ubuntu@1.2.3.4        # other server
#   (uses the key Z:\Keys\whibe.in_key.pem by default; override with SSH_KEY=/path/key.pem)
set -euo pipefail

TARGET="${1:-ubuntu@15.252.233.55}"
GTM_ID="GTM-TX74GZM3"
SSH_OPTS=(-o StrictHostKeyChecking=accept-new)
SSH_KEY="${SSH_KEY:-/z/Keys/whibe.in_key.pem}"
if [[ ! -f "$SSH_KEY" ]]; then
  echo "SSH key not found: $SSH_KEY (set SSH_KEY=/path/to/key.pem)" >&2; exit 1
fi
SSH_OPTS+=(-i "$SSH_KEY" -o IdentitiesOnly=yes)

echo "==> Local: checking main is pushed"
git fetch origin main --quiet
if [[ "$(git rev-parse main)" != "$(git rev-parse origin/main)" ]]; then
  echo "Local main and origin/main differ. Run: git checkout main && git pull && git push" >&2
  exit 1
fi
echo "    main = $(git rev-parse --short main)"

echo "==> Server ${TARGET}: fix analytics env + deploy main"
ssh "${SSH_OPTS[@]}" "$TARGET" "GTM_ID='$GTM_ID' bash -s" <<'REMOTE'
set -euo pipefail
for d in "$HOME/whibe/waitlist-web" "$HOME/waitlist-web"; do
  if [[ -d "$d/.git" ]]; then APP_DIR="$d"; break; fi
done
: "${APP_DIR:?waitlist-web repo not found in ~/whibe/waitlist-web or ~/waitlist-web}"
cd "$APP_DIR"
echo "    repo: $APP_DIR"

[[ -f .env.production ]] || cp .env.production.example .env.production
sed -i '/^VITE_ENABLE_ANALYTICS=/d;/^VITE_GTM_ID=/d' .env.production
printf '\nVITE_ENABLE_ANALYTICS=true\nVITE_GTM_ID=%s\n' "$GTM_ID" >> .env.production
sed -i '/^$/N;/^\n$/D' .env.production
echo "    .env.production analytics:"; grep -E '^VITE_(ENABLE_ANALYTICS|GTM_ID)=' .env.production | sed 's/^/      /'

APP_DIR="$APP_DIR" bash deploy/server-update.sh

if grep -q googletagmanager /var/www/whibe-waitlist/index.html; then
  echo "    OK: GTM is in /var/www/whibe-waitlist/index.html"
else
  echo "    ERROR: GTM missing from the published page" >&2; exit 1
fi
REMOTE

echo "==> Live check: https://whibe.in"
if curl -fsS "https://whibe.in/?nocache=$(date +%s)" | grep -q "$GTM_ID"; then
  echo "DONE: whibe.in is live with analytics ($GTM_ID). Open it on your devices and watch GA4 Realtime."
else
  echo "Deployed, but the live page doesn't show $GTM_ID yet (cache?). Tell Claude to recheck." >&2
  exit 1
fi
