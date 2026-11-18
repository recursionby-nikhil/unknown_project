FROM node:alpine

WORKDIR /app

COPY package.json ./
COPY content.js server.js token.js ./

USER node

EXPOSE 4001

CMD ["node", "server.js"]
