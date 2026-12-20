# API image: Express + Prisma. Build context is the repository root.
FROM node:22-bookworm-slim

WORKDIR /app

RUN apt-get update \
 && apt-get install -y --no-install-recommends openssl ca-certificates \
 && rm -rf /var/lib/apt/lists/*

# Workspace manifests first so the dependency layer is cached.
COPY package.json package-lock.json ./
COPY server/package.json ./server/package.json
COPY client/package.json ./client/package.json

RUN npm ci -w server --no-audit --no-fund

COPY server ./server

# Challenge attachments are read at runtime from <repo root>/challenges/assets
# (see server/src/routes/challenge.routes.js). Without this the deployed API
# lists no files and the download links never appear.
COPY challenges/assets ./challenges/assets

WORKDIR /app/server

# Regenerate the Prisma client for this platform. The placeholder URL only
# satisfies config loading — generate never connects to a database.
RUN DATABASE_URL="postgresql://build:build@localhost:5432/build?schema=public" \
    npx --no-install prisma generate

COPY deploy/api-entrypoint.sh /usr/local/bin/api-entrypoint
RUN chmod +x /usr/local/bin/api-entrypoint

ENV NODE_ENV=production

EXPOSE 4000

ENTRYPOINT ["api-entrypoint"]
