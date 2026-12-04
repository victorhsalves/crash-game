#!/bin/sh
# Runs on the VPS, copied and executed by .github/workflows/deploy.yml.
# Usage: sh deploy-remote.sh <image-tag> <sha> <ghcr-user>
# The GHCR token is read from stdin (never from argv or files).
set -eu

TAG="$1"
SHA="$2"
GHCR_USER="$3"

APP_DIR="/root/apps/crash-game"
WEB_DIR="/var/www/crash-game"
VHOST_SRC="$APP_DIR/crash-game.conf"
VHOST_DST="/etc/nginx/conf.d/crash-game.conf"
DIST_ARCHIVE="$APP_DIR/web-dist.tgz"

cd "$APP_DIR"

if [ ! -f .env ]; then
  echo ".env not found in $APP_DIR (bootstrap not done)" >&2
  exit 1
fi

set -a
. ./.env
set +a

COMPOSE="docker compose -f docker-compose.prod.yml"

read -r GHCR_TOKEN || true
printf '%s' "$GHCR_TOKEN" | docker login ghcr.io -u "$GHCR_USER" --password-stdin >/dev/null
unset GHCR_TOKEN
trap 'docker logout ghcr.io >/dev/null 2>&1 || true' EXIT

# 1. Apply the vhost, restoring the previous one if nginx rejects it.
BKP="${VHOST_DST}.bak"
[ -f "$VHOST_SRC" ] || { echo "vhost source not found: $VHOST_SRC" >&2; exit 1; }
if [ -f "$VHOST_DST" ]; then
  cp -p "$VHOST_DST" "$BKP"
fi
cp "$VHOST_SRC" "$VHOST_DST"
if nginx -t; then
  systemctl reload nginx
else
  if [ -f "$BKP" ]; then
    cp -p "$BKP" "$VHOST_DST"
  else
    rm -f "$VHOST_DST"
  fi
  echo "nginx rejected the vhost; nothing was swapped" >&2
  exit 1
fi

# 2. Observability network, Prometheus targets and the project dashboard. Without
# the VPS stack only the network is created. The .tmp names do not match *.yml or
# *.json, so neither Prometheus nor Grafana ever reads a half-written file.
OBS_DIR="/root/apps/observability"
docker network inspect observability >/dev/null 2>&1 || docker network create observability >/dev/null
if [ -d "$OBS_DIR/targets" ]; then
  cp "$APP_DIR/observability/targets.yml" "$OBS_DIR/targets/crash-game.yml.tmp"
  mv "$OBS_DIR/targets/crash-game.yml.tmp" "$OBS_DIR/targets/crash-game.yml"
fi
if [ -d "$OBS_DIR/grafana/dashboards" ]; then
  mkdir -p "$OBS_DIR/grafana/dashboards/crash-game"
  cp "$APP_DIR/observability/crash-game-overview.json" "$OBS_DIR/grafana/dashboards/crash-game/crash-game-overview.json.tmp"
  mv "$OBS_DIR/grafana/dashboards/crash-game/crash-game-overview.json.tmp" "$OBS_DIR/grafana/dashboards/crash-game/crash-game-overview.json"
fi

# 3. Pull the new artifacts.
echo "$TAG" > .deploy-sha.next
export IMAGE_TAG="$TAG"
$COMPOSE pull

# 4. Infrastructure (idempotent) and migrations. Keycloak is the shared VPS
# stack (/root/apps/keycloak), reached through the external "auth" network.
docker network inspect auth >/dev/null 2>&1 || { echo "network 'auth' not found (shared Keycloak not installed)" >&2; exit 1; }
$COMPOSE up -d --wait postgres rabbitmq
$COMPOSE --profile migrate run --rm migrate-games
$COMPOSE --profile migrate run --rm migrate-wallets

# 5. Swap application containers. Kong is recreated afterwards so it resolves
# the new upstream IPs (it caches them and would answer 502 otherwise).
$COMPOSE up -d --no-deps games wallets
$COMPOSE up -d --no-deps --force-recreate kong

# 6. Health gate (90s) through Kong.
ok=0
i=0
while [ "$i" -lt 45 ]; do
  if curl -fsS "http://127.0.0.1:${KONG_PORT}/games/health" >/dev/null 2>&1 \
     && curl -fsS "http://127.0.0.1:${KONG_PORT}/wallets/health" >/dev/null 2>&1; then
    ok=1
    break
  fi
  i=$((i + 1))
  sleep 2
done

if [ "$ok" -ne 1 ]; then
  echo "health gate failed" >&2
  $COMPOSE logs --tail 60 games wallets kong >&2 || true
  if [ -f .deploy-sha ]; then
    PREV="$(cat .deploy-sha)"
    echo "rolling back to $PREV" >&2
    IMAGE_TAG="$PREV" $COMPOSE up -d --no-deps games wallets
    IMAGE_TAG="$PREV" $COMPOSE up -d --no-deps --force-recreate kong
  fi
  exit 1
fi

# 7. Remove containers of services no longer declared (the former per-project Keycloak).
$COMPOSE up -d --no-deps --remove-orphans games wallets

# 8. Frontend release (atomic symlink swap, keep the last 5 releases).
if [ -f "$DIST_ARCHIVE" ]; then
  mkdir -p "$WEB_DIR/releases/$SHA"
  tar -xzf "$DIST_ARCHIVE" -C "$WEB_DIR/releases/$SHA"
  ln -sfn "$WEB_DIR/releases/$SHA" "$WEB_DIR/current.tmp"
  mv -T "$WEB_DIR/current.tmp" "$WEB_DIR/current"
  rm -f "$DIST_ARCHIVE"
  ls -1dt "$WEB_DIR"/releases/*/ | tail -n +6 | xargs -r rm -rf
fi

mv .deploy-sha.next .deploy-sha
docker image prune -f >/dev/null 2>&1 || true
echo "deploy ok: $TAG"
