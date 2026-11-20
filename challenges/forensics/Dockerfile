FROM node:alpine

WORKDIR /app

COPY package.json ./
COPY content.js server.js ./

USER node

EXPOSE 4002

CMD ["node", "server.js"]
