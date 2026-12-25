#!/usr/bin/env bash
# Promote one prebuilt waitlist-web image onto the EC2 host.
#
# The image is built in GitHub Actions. This script pulls that tag, health-checks
# it on 127.0.0.1 before touching the live site, then replaces only waitlist-web.
# It does not rebuild the app, run migrations, or change the Connect stack.
set -euo pipefail

log() { printf '%s %s\n' "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$*"; }
die() { log "ERROR: $*"; exit 1; }

is_sha() { [[ "${1:-}" =~ ^[0-9a-f]{40}$ ]]; }
is_image() { [[ "${1:-}" =~ ^ghcr\.io/[a-z0-9._/-]+:[A-Za-z0-9._-]+$ ]]; }
is_safe_path() {
  local p="${1:-}"
  [[ "$p" =~ ^/[A-Za-z0-9._/-]+$ ]] || return 1
  [[ "$p" != *..* ]] || return 1
  case "$p" in
    / | /root | /home | /var | /etc | /usr | /bin | /tmp | /var/www) return 1 ;;
  esac
}

read_env_key() {
  local key="$1" file="$2" line
  [[ -f "$file" ]] || return 0
  line="$(grep -E "^${key}=" "$file" | tail -n 1 || true)"
  line="${line#"${key}"=}"
  line="${line%\"}"
  line="${line#\"}"
  line="${line%\'}"
  line="${line#\'}"
  printf '%s' "$line"
}

self_test() {
  is_sha "0123456789abcdef0123456789abcdef01234567"
  if is_sha "abc"; then die "short sha accepted"; fi
  if is_sha "zzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzzz"; then die "non-hex sha accepted"; fi
  is_image "ghcr.io/mangalyadav-hmw/waitlist-web:0123456789abcdef0123456789abcdef01234567"
  is_image "ghcr.io/mangalyadav-hmw/waitlist-web:main"
  if is_image "nginx:latest"; then die "non-ghcr image accepted"; fi
  if is_image "ghcr.io/org/app:tag;rm -rf"; then die "image metacharacters accepted"; fi
  is_safe_path "/var/www/whibe-waitlist"
  is_safe_path "/home/ubuntu/waitlist-web"
  if is_safe_path "/etc"; then die "unsafe path accepted"; fi
  if is_safe_path "/var/www/../etc"; then die "path traversal accepted"; fi
  if is_safe_path "waitlist-web"; then die "relative path accepted"; fi
  log "self-test ok"
}

if [[ "${1:-}" == "--self-test" ]]; then
  self_test
  exit 0
fi

: "${GIT_SHA:?GIT_SHA is required}"
: "${IMAGE:?IMAGE is required}"
is_sha "$GIT_SHA" || die "GIT_SHA must be a 40-character lowercase hex commit"
is_image "$IMAGE" || die "IMAGE must be an immutable ghcr.io reference"

APP_DIR="${APP_DIR:-$HOME/waitlist-web}"
APP_DIR="${APP_DIR/#\~/$HOME}"
is_safe_path "$APP_DIR" || die "APP_DIR must be a safe absolute path"
[[ -f "$APP_DIR/docker-compose.yml" ]] || die "docker-compose.yml not found in $APP_DIR"
cd "$APP_DIR"

WEB_ROOT="${WAITLIST_WEB_ROOT:-/var/www/whibe-waitlist}"
WEB_ROOT="${WEB_ROOT%/}"
if [[ "$WEB_ROOT" == "skip" ]]; then
  WEB_ROOT=""
fi
if [[ -n "$WEB_ROOT" ]]; then
  is_safe_path "$WEB_ROOT" || die "WAITLIST_WEB_ROOT is not a safe absolute path"
fi

CANDIDATE_NAME="waitlist-web-candidate"
CANDIDATE_PORT="${CANDIDATE_PORT:-8090}"
[[ "$CANDIDATE_PORT" =~ ^[0-9]+$ ]] || die "CANDIDATE_PORT must be numeric"
CONNECT_NETWORK="${CONNECT_NETWORK:-connect-waitlist-ec2_default}"
[[ "$CONNECT_NETWORK" =~ ^[A-Za-z0-9._-]+$ ]] || die "CONNECT_NETWORK contains unsupported characters"
STATE_DIR="$APP_DIR/.deploy-state"
mkdir -p "$STATE_DIR"

CONNECT_UPSTREAM="${CONNECT_UPSTREAM:-$(read_env_key CONNECT_UPSTREAM "$APP_DIR/.env")}"
CONNECT_UPSTREAM="${CONNECT_UPSTREAM:-connect-api:3000}"
[[ "$CONNECT_UPSTREAM" =~ ^[A-Za-z0-9._:-]+$ ]] || die "CONNECT_UPSTREAM contains unsupported characters"

PUBLIC_BASE_URL="${PUBLIC_BASE_URL:-https://whibe.in}"
PUBLIC_BASE_URL="${PUBLIC_BASE_URL%/}"
if [[ "$PUBLIC_BASE_URL" == "skip" ]]; then
  PUBLIC_BASE_URL=""
fi
REQUIRE_MAIN_TIP="${REQUIRE_MAIN_TIP:-1}"
DEPLOYED_BY="${DEPLOYED_BY:-unknown}"

ROLLBACK_STATUS="not_needed"
WEBSYNC=0
SWAP_MOVED=0
CONTAINER_MUTATED=0
SKIPPED=0
PREVIOUS_IMAGE=""
ROLLING_BACK=0
RESULT="failed"

need_sudo=0
if [[ -n "$WEB_ROOT" && -d "$WEB_ROOT" ]]; then
  if [[ ! -w "$WEB_ROOT" || ! -w "$(dirname "$WEB_ROOT")" ]]; then
    need_sudo=1
  fi
fi

priv() {
  if [[ "$need_sudo" == "1" ]]; then
    sudo -n "$@"
  else
    "$@"
  fi
}

cleanup_candidate() {
  docker rm -f "$CANDIDATE_NAME" >/dev/null 2>&1 || true
}

base_compose() {
  docker compose -f "$APP_DIR/docker-compose.yml" "$@"
}

compose() {
  docker compose -f "$APP_DIR/docker-compose.yml" -f "$STATE_DIR/image.override.yml" "$@"
}

write_override() {
  local image="$1"
  printf 'services:\n  waitlist-web:\n    image: %s\n' "$image" >"$STATE_DIR/image.override.yml"
}

current_image() {
  local cid
  cid="$(base_compose ps -aq waitlist-web 2>/dev/null | head -n 1 || true)"
  if [[ -n "$cid" ]]; then
    docker inspect -f '{{.Config.Image}}' "$cid" 2>/dev/null || true
  fi
}

wait_for_health() {
  local url="$1" i body
  for i in $(seq 1 30); do
    body="$(curl -fsS --max-time 3 "$url" 2>/dev/null || true)"
    if [[ "$body" == *"\"status\":\"ok\""* && "$body" == *"\"sha\":\"${GIT_SHA}\""* ]]; then
      printf '%s' "$body"
      return 0
    fi
    sleep 1
  done
  return 1
}

wait_for_api() {
  local url="$1" i body
  for i in $(seq 1 10); do
    body="$(curl -fsS --max-time 10 "$url" 2>/dev/null || true)"
    if [[ "$body" == "{"* ]]; then
      printf '%s' "${body:0:180}"
      return 0
    fi
    sleep 3
  done
  return 1
}

published_base() {
  local mapping hostport
  mapping="$(compose port waitlist-web 80 2>/dev/null | head -n 1 || true)"
  hostport="${mapping##*:}"
  [[ "$hostport" =~ ^[0-9]+$ ]] || return 1
  printf 'http://127.0.0.1:%s' "$hostport"
}

fetch_public() {
  local path="$1" body host
  body="$(curl -fsS --max-time 20 "${PUBLIC_BASE_URL}${path}" 2>/dev/null || true)"
  if [[ -n "$body" ]]; then
    printf '%s' "$body"
    return 0
  fi
  [[ "$PUBLIC_BASE_URL" =~ ^https?://([^/:]+) ]] || return 1
  host="${BASH_REMATCH[1]}"
  if [[ "$PUBLIC_BASE_URL" == https://* ]]; then
    body="$(curl -fsS --max-time 20 --resolve "${host}:443:127.0.0.1" "${PUBLIC_BASE_URL}${path}" 2>/dev/null || true)"
  else
    body="$(curl -fsS --max-time 20 --resolve "${host}:80:127.0.0.1" "${PUBLIC_BASE_URL}${path}" 2>/dev/null || true)"
  fi
  [[ -n "$body" ]] || return 1
  printf '%s' "$body"
}

swap_webroot() {
  local tmp stage prev
  [[ -n "$WEB_ROOT" && -d "$WEB_ROOT" ]] || {
    log "Static web root absent; host nginx files left unchanged"
    return 0
  }
  tmp="$(mktemp -d)"
  docker cp "$CANDIDATE_NAME:/usr/share/nginx/html/." "$tmp/"
  grep -q "\"sha\":\"${GIT_SHA}\"" "$tmp/version.json" || die "Candidate files do not contain ${GIT_SHA}"
  stage="${WEB_ROOT}.incoming"
  prev="${WEB_ROOT}.previous"
  priv rm -rf "$stage"
  priv mkdir -p "$stage"
  priv cp -a "$tmp/." "$stage/"
  rm -rf "$tmp"
  priv rm -rf "$prev"
  priv mv "$WEB_ROOT" "$prev"
  SWAP_MOVED=1
  if ! priv mv "$stage" "$WEB_ROOT"; then
    if priv mv "$prev" "$WEB_ROOT"; then
      SWAP_MOVED=0
    fi
    die "Web root swap failed; previous files were put back when possible"
  fi
  WEBSYNC=1
  log "Host web root updated: $WEB_ROOT"
}

restore_webroot() {
  [[ -n "$WEB_ROOT" && -d "${WEB_ROOT}.previous" ]] || return 0
  priv rm -rf "${WEB_ROOT}.failed" || return 1
  if [[ -d "$WEB_ROOT" ]]; then
    priv mv "$WEB_ROOT" "${WEB_ROOT}.failed" || return 1
  fi
  priv mv "${WEB_ROOT}.previous" "$WEB_ROOT" || return 1
  log "Restored host web root from the previous release"
}

rollback() {
  local failed=0
  log "Restoring the previous waitlist release"
  if [[ "$WEBSYNC" == "1" || "$SWAP_MOVED" == "1" ]]; then
    restore_webroot || failed=1
  fi
  if [[ "$CONTAINER_MUTATED" == "1" ]]; then
    if [[ -z "$PREVIOUS_IMAGE" ]]; then
      log "No previous container image was recorded; stopping the new container"
      compose stop waitlist-web >/dev/null 2>&1 || true
      failed=1
    else
      write_override "$PREVIOUS_IMAGE"
      if compose up -d --no-deps --no-build --force-recreate --wait --wait-timeout 90 waitlist-web; then
        log "Previous image is running: $PREVIOUS_IMAGE"
      else
        log "Previous image did not become healthy: $PREVIOUS_IMAGE"
        failed=1
      fi
    fi
  fi
  return "$failed"
}

finish() {
  local code=$?
  cleanup_candidate
  if [[ "$code" -ne 0 && ( "$WEBSYNC" == "1" || "$SWAP_MOVED" == "1" || "$CONTAINER_MUTATED" == "1" ) && "$ROLLING_BACK" != "1" ]]; then
    ROLLING_BACK=1
    if rollback; then
      ROLLBACK_STATUS="restored"
    else
      ROLLBACK_STATUS="failed"
    fi
  fi
  if [[ "$SKIPPED" == "1" ]]; then
    RESULT="skipped"
  elif [[ "$code" -eq 0 ]]; then
    RESULT="success"
  else
    RESULT="failed"
  fi
  printf '%s sha=%s image=%s by=%s result=%s rollback=%s\n' \
    "$(date -u +%Y-%m-%dT%H:%M:%SZ)" "$GIT_SHA" "$IMAGE" "$DEPLOYED_BY" "$RESULT" "$ROLLBACK_STATUS" \
    >>"$STATE_DIR/history.log" || true
  log "ROLLBACK_STATUS=$ROLLBACK_STATUS"
  log "DEPLOY_RESULT=$RESULT"
  exit "$code"
}
trap finish EXIT

main_tip_ok() {
  [[ "$REQUIRE_MAIN_TIP" == "1" ]] || return 0
  local tip
  tip="$(GIT_TERMINAL_PROMPT=0 git ls-remote origin refs/heads/main 2>/dev/null | awk 'NR==1 { print $1 }' || true)"
  if ! is_sha "$tip"; then
    log "Could not read origin/main from the server; the GitHub Actions guard remains in effect"
    return 0
  fi
  if [[ "$tip" != "$GIT_SHA" ]]; then
    SKIPPED=1
    log "SKIP newer main ${tip} is ahead of ${GIT_SHA}"
    exit 0
  fi
}

pull_image() {
  local status=0
  if [[ -n "${GHCR_PULL_TOKEN:-}" ]]; then
    : "${GHCR_USERNAME:?GHCR_USERNAME is required when GHCR_PULL_TOKEN is set}"
    if ! printf '%s' "$GHCR_PULL_TOKEN" | docker login ghcr.io -u "$GHCR_USERNAME" --password-stdin >/dev/null; then
      log "Registry login failed; trying the pull anyway"
      status=0
    fi
    unset GHCR_PULL_TOKEN
  fi
  docker pull "$IMAGE" || status=1
  docker logout ghcr.io >/dev/null 2>&1 || true
  return "$status"
}

log "Deploy start sha=${GIT_SHA} image=${IMAGE} by=${DEPLOYED_BY}"
main_tip_ok

docker version >/dev/null
docker compose version >/dev/null
docker network inspect "$CONNECT_NETWORK" >/dev/null \
  || die "Docker network ${CONNECT_NETWORK} is missing. Start the Connect stack first. waitlist-web was not changed."

pull_image || die "Could not pull ${IMAGE}. The running release was left in place."

revision="$(docker image inspect -f '{{ index .Config.Labels "org.opencontainers.image.revision" }}' "$IMAGE" 2>/dev/null || true)"
[[ "$revision" == "$GIT_SHA" ]] || die "Refusing ${IMAGE}: image revision is '${revision}', expected ${GIT_SHA}"

cleanup_candidate
log "Starting candidate on 127.0.0.1:${CANDIDATE_PORT}"
docker run -d --name "$CANDIDATE_NAME" \
  --network "$CONNECT_NETWORK" \
  --add-host host.docker.internal:host-gateway \
  -e "CONNECT_UPSTREAM=${CONNECT_UPSTREAM}" \
  -p "127.0.0.1:${CANDIDATE_PORT}:80" \
  "$IMAGE" >/dev/null

if ! health="$(wait_for_health "http://127.0.0.1:${CANDIDATE_PORT}/health")"; then
  docker logs "$CANDIDATE_NAME" >&2 || true
  die "Candidate /health did not report ${GIT_SHA}. The live release was left in place."
fi
log "Candidate health ok: ${health}"

if ! api="$(wait_for_api "http://127.0.0.1:${CANDIDATE_PORT}/api/v1/public/waitlist/config")"; then
  docker logs "$CANDIDATE_NAME" >&2 || true
  die "Candidate could not reach Connect /api/v1/public/waitlist/config. The live release was left in place."
fi
log "Candidate API ok: ${api}"

main_tip_ok

PREVIOUS_IMAGE="$(current_image || true)"
printf '%s\n' "$PREVIOUS_IMAGE" >"$STATE_DIR/previous-image"
log "Previous image: ${PREVIOUS_IMAGE:-<none>}"

swap_webroot
write_override "$IMAGE"
CONTAINER_MUTATED=1
log "Replacing only the waitlist-web container"
if ! compose up -d --no-deps --no-build --force-recreate --wait --wait-timeout 90 waitlist-web; then
  compose logs --tail 100 waitlist-web >&2 || true
  die "waitlist-web did not become healthy"
fi

published="$(published_base)" || die "Could not resolve the published waitlist port"
log "Published at ${published}"

if ! prod="$(wait_for_health "${published}/health")"; then
  die "Published container /health did not report ${GIT_SHA}"
fi
log "Published health ok: ${prod}"

if ! prod_api="$(wait_for_api "${published}/api/v1/public/waitlist/config")"; then
  die "Published container cannot reach Connect"
fi
log "Published API ok: ${prod_api}"

if [[ "$WEBSYNC" == "1" ]]; then
  if ! grep -q "\"sha\":\"${GIT_SHA}\"" "$WEB_ROOT/version.json" \
    && ! priv grep -q "\"sha\":\"${GIT_SHA}\"" "$WEB_ROOT/version.json"; then
    die "Web root version does not match ${GIT_SHA}"
  fi
fi

if [[ -n "$PUBLIC_BASE_URL" ]]; then
  if ! public_version="$(fetch_public "/version.json")"; then
    die "No response from ${PUBLIC_BASE_URL}/version.json"
  fi
  [[ "$public_version" == *"\"sha\":\"${GIT_SHA}\""* ]] \
    || die "${PUBLIC_BASE_URL}/version.json is not ${GIT_SHA}"
  if ! public_api="$(fetch_public "/api/v1/public/waitlist/config")"; then
    die "No response from ${PUBLIC_BASE_URL}/api/v1/public/waitlist/config"
  fi
  [[ "$public_api" == "{"* ]] || die "Production API response was not JSON"
  log "Production URL ok: ${PUBLIC_BASE_URL}"
fi

printf '%s\n' "$IMAGE" >"$STATE_DIR/current-image"
printf '%s\n' "$GIT_SHA" >"$STATE_DIR/current-sha"
docker image prune -f >/dev/null || true
if [[ -n "$WEB_ROOT" ]]; then
  priv rm -rf "${WEB_ROOT}.failed" "${WEB_ROOT}.incoming" || true
fi
log "Deploy succeeded"
