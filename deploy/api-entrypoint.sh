#!/bin/sh
set -e

echo "[api] applying database migrations"
npx --no-install prisma migrate deploy

echo "[api] starting on port ${PORT:-4000}"
exec node src/server.js
