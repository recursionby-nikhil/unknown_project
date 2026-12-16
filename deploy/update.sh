#!/usr/bin/env bash
# Pull the latest code and rebuild the platform stack in place.
# The API entrypoint applies pending migrations before it starts.
#
#   ./deploy/update.sh
set -euo pipefail

cd "$(dirname "$0")"

if [ ! -f .env ]; then
  echo "deploy/.env is missing" >&2
  exit 1
fi

git -C .. pull --ff-only
docker compose up -d --build
docker image prune -f
docker compose ps
