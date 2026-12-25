#!/usr/bin/env bash
# Recover whibe.in waitlist API when Postgres/Redis fail or /api returns 500.
# Common cause on t3.micro: root disk 100% full (Mongo container logs + images).
#
# Usage (on the whibe EC2 host):
#   cd ~/waitlist-web
#   bash deploy/repair-whibe-api.sh
set -euo pipefail

ROOT="$(cd "$(dirname "$0")/.." && pwd)"
COMPOSE_FILE="${ROOT}/deploy/docker-compose.connect-waitlist.yml"
ENV_FILE="${ROOT}/deploy/connect.env"

if [[ ! -f "$ENV_FILE" ]]; then
  echo "Missing $ENV_FILE — run ./deploy/setup-connect-waitlist-ec2.sh first." >&2
  exit 1
fi

df -h /

echo "==> Truncating oversized Docker JSON logs (keeps containers running)"
while IFS= read -r -d '' log; do
  size_mb=$(du -m "$log" | cut -f1)
  if [[ "$size_mb" -ge 50 ]]; then
    echo "    truncate ${size_mb}MB $(basename "$(dirname "$log")")"
    sudo truncate -s 0 "$log"
  fi
done < <(sudo find /var/lib/docker/containers -name '*-json.log' -print0 2>/dev/null || true)

sudo apt-get clean -qq 2>/dev/null || true
docker builder prune -af 2>/dev/null || true

echo "==> Disk after cleanup"
df -h /

avail_kb=$(df -k / | awk 'NR==2 {print $4}')
if [[ "${avail_kb:-0}" -lt 200000 ]]; then
  echo ""
  echo "WARNING: less than ~200MB free on /. Resize the EBS volume or prune unused images:" >&2
  echo "  docker image ls" >&2
  echo "  sudo du -xh --max-depth=1 /var/lib | sort -hr | head" >&2
fi

if ! grep -q max-size /etc/docker/daemon.json 2>/dev/null; then
  echo "==> Enabling Docker log rotation (50m x 3)"
  sudo mkdir -p /etc/docker
  sudo tee /etc/docker/daemon.json >/dev/null <<'JSON'
{
  "log-driver": "json-file",
  "log-opts": {
    "max-size": "50m",
    "max-file": "3"
  }
}
JSON
  sudo systemctl reload docker 2>/dev/null || sudo systemctl restart docker
  sleep 3
fi

echo "==> Restarting Connect stack"
docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" restart postgres redis mongo connect-api

echo "==> Waiting for API"
for _ in $(seq 1 36); do
  if curl -fsS http://127.0.0.1:3000/health/live >/dev/null 2>&1; then
    break
  fi
  sleep 5
done

if ! curl -fsS http://127.0.0.1:3000/api/v1/public/waitlist/config >/dev/null; then
  echo "ERROR: waitlist config still failing — check connect-api logs:" >&2
  docker compose -f "$COMPOSE_FILE" --env-file "$ENV_FILE" logs connect-api --tail 60 >&2
  exit 1
fi

echo "OK: $(curl -fsS http://127.0.0.1:3000/api/v1/public/waitlist/config | head -c 120)"
echo "Public: curl -fsS https://whibe.in/api/v1/public/waitlist/config | head -c 120"