FROM node:alpine

WORKDIR /app

COPY package.json ./
COPY content.js server.js ./

USER node

EXPOSE 4003

CMD ["node", "server.js"]
