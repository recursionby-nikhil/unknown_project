FROM node:alpine

WORKDIR /app

COPY package.json ./
COPY content.js server.js ./

USER node

EXPOSE 8080 2026

CMD ["node", "server.js"]
