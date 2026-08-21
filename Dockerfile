FROM node:20-bookworm-slim AS runtime
WORKDIR /app

ENV NODE_ENV=production

COPY api/package.json ./api/package.json
RUN npm install --prefix api --omit=dev

COPY api ./api
COPY design ./design
COPY package.json ./package.json

WORKDIR /app/api
EXPOSE 4171

CMD ["sh", "-c", "node src/migrate.js && node src/seed.js && node src/server.js"]
