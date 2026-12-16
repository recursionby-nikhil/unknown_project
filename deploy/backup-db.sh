#!/usr/bin/env bash
# Dump the platform database to deploy/backups/ and drop copies older than 14 days.
#
#   ./deploy/backup-db.sh
#
# Suggested cron entry (03:17 server time):
#   17 3 * * * cd /home/ubuntu/unknown_project/deploy && ./backup-db.sh >> backups/backup.log 2>&1
set -euo pipefail

cd "$(dirname "$0")"

if [ ! -f .env ]; then
  echo "deploy/.env is missing" >&2
  exit 1
fi

set -a
# shellcheck disable=SC1091
. ./.env
set +a

BACKUP_DIR="${BACKUP_DIR:-backups}"
STAMP="$(date -u +%Y%m%dT%H%M%SZ)"

mkdir -p "$BACKUP_DIR"

docker compose exec -T db \
  pg_dump -U "${POSTGRES_USER:?}" -d "${POSTGRES_DB:?}" \
  | gzip > "$BACKUP_DIR/db-$STAMP.sql.gz"

find "$BACKUP_DIR" -name 'db-*.sql.gz' -mtime +13 -delete

echo "backup written: $BACKUP_DIR/db-$STAMP.sql.gz"
