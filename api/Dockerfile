FROM node:18-alpine

WORKDIR /app

# Copiar package.json primero para aprovechar caché de capas de Docker
COPY package.json .
RUN npm install --production

# Copiar el código fuente
COPY server.js .

EXPOSE 4000

CMD ["node", "server.js"]
