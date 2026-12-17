#!/usr/bin/env bash
# Bootstrap Connect (API + Postgres + Redis) on the same EC2 as waitlist-web Docker.
# API listens on 127.0.0.1:3000 for the waitlist nginx proxy (host.docker.internal:3000).
#
# Prereqs: Docker, docker compose v2, GHCR read access to Connect image.
#
# Usage:
#   cd ~/waitlist-web
#   chmod +x deploy/setup-connect-waitlist-ec2.sh
#   ./deploy/setup-connect-waitlist-ec2.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
ENV_FILE="${ROOT}/deploy/connect.env"
COMPOSE_FILE="${ROOT}/deploy/docker-compose.connect-waitlist.yml"

if ! command -v docker >/dev/null 2>&1; then
  echo "ERROR: install Docker first (see deploy/DOCKER.md)." >&2
  exit 1
fi

if ! docker compose version >/dev/null 2>&1; then
  echo "ERROR: docker compose v2 is required." >&2
  exit 1
fi

public_ip() {
  curl -fsS --max-time 2 http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null \
    || curl -fsS --max-time 3 https://api.ipify.org 2>/dev/null \
    || true
}

gen_secret() {
  openssl rand -hex 24
}

if [[ ! -f "$ENV_FILE" ]]; then
  echo "==> Creating deploy/connect.env from example"
  cp "${ROOT}/deploy/connect.env.example" "$ENV_FILE"
  ip="$(public_ip)"
  if [[ -n "$ip" ]]; then
    sed -i "s|http://YOUR_PUBLIC_IP|http://${ip}|g" "$ENV_FILE"
    sed -i "s|YOUR_PUBLIC_IP|${ip}|g" "$ENV_FILE"
  fi
  pw="$(gen_secret)"
  sed -i "s|POSTGRES_PASSWORD=change_me_strong_password|POSTGRES_PASSWORD=${pw}|" "$ENV_FILE"
  sed -i "s|change_me_access_secret_min_32_chars_long|jwt_access_$(gen_secret)|" "$ENV_FILE"
  sed -i "s|change_me_refresh_secret_min_32_chars_long|jwt_refresh_$(gen_secret)|" "$ENV_FILE"
  sed -i "s|change_me_csrf_secret_min_32_chars_long|csrf_$(gen_secret)|" "$ENV_FILE"
  echo "    Edit DEPLOY_IMAGE / docker login if needed: nano deploy/connect.env"
else
  echo "==> Using existing deploy/connect.env"
fi

# shellcheck disable=SC1090
set -a
source "$ENV_FILE"
set +a

if ! docker image inspect "${DEPLOY_IMAGE}" >/dev/null 2>&1; then
  echo "==> Pulling ${DEPLOY_IMAGE}"
  if ! docker pull "${DEPLOY_IMAGE}"; then
    echo ""
    echo "Pull failed. Log in to GHCR (PAT with read:packages):" >&2
    echo '  echo "$GITHUB_TOKEN" | docker login ghcr.io -u YOUR_GITHUB_USER --password-stdin' >&2
    echo "Then re-run: ./deploy/setup-connect-waitlist-ec2.sh" >&2
    exit 1
  fi
fi

if ss -tlnp 2>/dev/null | grep -qE ':3000\b'; then
  echo "WARNING: port 3000 is already in use. Stop the other service or change Connect port." >&2
  ss -tlnp 2>/dev/null | grep ':3000' || true
fi

echo "==> Starting Connect (postgres + redis + api)"
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" up -d

echo "==> Waiting for API (up to ~3 min)…"
for _ in $(seq 1 36); do
  if curl -fsS http://127.0.0.1:3000/health/live >/dev/null 2>&1; then
    break
  fi
  sleep 5
done

echo "==> Waitlist config via Connect"
curl -sS http://127.0.0.1:3000/api/v1/public/waitlist/config | head -c 200 || true
echo ""

echo ""
echo "If waitlist-web is running in Docker, verify proxied API:"
echo "  curl -sS http://127.0.0.1/api/v1/public/waitlist/config | head -c 200"
echo ""
echo "Restart waitlist after Connect is up:"
echo "  cd ~/waitlist-web && docker compose up -d"
echo ""
echo "Logs: docker compose -f deploy/docker-compose.connect-waitlist.yml --env-file deploy/connect.env logs -f connect-api"