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
  local token ip
  token="$(curl -fsS --max-time 2 -X PUT "http://169.254.169.254/latest/api/token" \
    -H "X-aws-ec2-metadata-token-ttl-seconds: 60" 2>/dev/null || true)"
  if [[ -n "$token" ]]; then
    ip="$(curl -fsS --max-time 2 -H "X-aws-ec2-metadata-token: $token" \
      http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null || true)"
    if [[ -n "$ip" ]]; then
      echo "$ip"
      return
    fi
  fi
  curl -fsS --max-time 2 http://169.254.169.254/latest/meta-data/public-ipv4 2>/dev/null \
    || curl -fsS --max-time 3 https://api.ipify.org 2>/dev/null \
    || true
}

gen_secret() {
  openssl rand -hex 24
}

env_var() {
  # Read KEY=value from deploy/connect.env (do not `source` — values may contain spaces).
  local key="$1"
  grep -E "^${key}=" "$ENV_FILE" | head -1 | cut -d= -f2- | sed 's/^["'\''']//;s/["'\''']$//'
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

DEPLOY_IMAGE="$(env_var DEPLOY_IMAGE)"
if [[ -z "$DEPLOY_IMAGE" ]]; then
  echo "ERROR: DEPLOY_IMAGE missing in $ENV_FILE" >&2
  exit 1
fi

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

echo "==> Waiting for API (up to ~5 min on small instances)…"
api_ok=0
for _ in $(seq 1 60); do
  if curl -fsS http://127.0.0.1:3000/health/live >/dev/null 2>&1; then
    api_ok=1
    break
  fi
  sleep 5
done

if [[ "$api_ok" -ne 1 ]]; then
  echo ""
  echo "ERROR: Connect did not become ready on :3000." >&2
  echo "Check logs (OOM / Prisma / env validation):" >&2
  docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" ps >&2
  docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" logs connect-api --tail 80 >&2
  echo "" >&2
  echo "Common fixes:" >&2
  echo "  - Replace YOUR_PUBLIC_IP in deploy/connect.env (metadata / curl https://api.ipify.org)" >&2
  echo "  - Ensure JWT_* and CSRF_* are not change_me_* (re-run setup after rm deploy/connect.env)" >&2
  echo "  - Low RAM: add swap or resize instance; see deploy/DOCKER.md" >&2
  exit 1
fi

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