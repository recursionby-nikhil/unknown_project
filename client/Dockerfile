# Client image: Vite build served by Caddy, which also terminates TLS and
# proxies /api to the API container. Build context is the repository root.
FROM node:22-bookworm-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
COPY client/package.json ./client/package.json
COPY server/package.json ./server/package.json

RUN npm ci -w client --no-audit --no-fund

COPY client ./client

RUN npm run build -w client

FROM caddy:2-alpine

COPY deploy/Caddyfile /etc/caddy/Caddyfile
COPY --from=build /app/client/dist /srv

EXPOSE 80 443 443/udp
