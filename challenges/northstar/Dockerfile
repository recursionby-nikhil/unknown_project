FROM node:alpine

WORKDIR /app

COPY package.json ./
COPY content.js server.js ./

USER node

EXPOSE 3000

CMD ["node", "server.js"]
