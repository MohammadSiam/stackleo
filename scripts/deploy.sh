#!/usr/bin/env bash
# Runs on the VPS, piped over SSH by .github/workflows/deploy.yml: checks out
# a commit, rebuilds the site under an image tag, and waits for its
# healthcheck. Old images stay, so a rollback is
#   PROD_TAG=prod-<old commit> docker compose up -d stackleo-app-prod
#
# Usage: deploy.sh <app dir> <commit> <service> <tag variable> <tag>
set -euo pipefail

APP_DIR=$1 REF=$2 SERVICE=$3 TAG_VAR=$4 TAG=$5

[ -n "$APP_DIR" ] || { echo "VPS_APP_DIR secret is not set" >&2; exit 1; }
cd "$APP_DIR"
git fetch --all --tags --prune --quiet
git checkout --quiet --force "$REF"
echo "Deploying $SERVICE as $TAG from $(git log -1 --format='%h %s')"

env "$TAG_VAR=$TAG" docker compose up -d --build "$SERVICE"

status=missing
for _ in $(seq 1 40); do
  status=$(docker inspect -f '{{.State.Health.Status}}' "$SERVICE" 2>/dev/null || echo missing)
  if [ "$status" = healthy ]; then
    echo "$SERVICE is healthy"
    exit 0
  fi
  [ "$status" = unhealthy ] && break
  sleep 6
done

echo "$SERVICE is not healthy ($status). Last logs:"
docker logs --tail 50 "$SERVICE" || true
exit 1
