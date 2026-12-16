# ---------- Stage 1: build (has all tools, gets thrown away) ----------
FROM node:24-slim AS build
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
COPY package.json package-lock.json ./
RUN npm ci
COPY . .
# "prisma generate" only reads the schema. It never connects, so this address is a harmless dummy.
RUN DATABASE_URL=postgresql://build:build@localhost:5432/build npx prisma generate
RUN npm run build

# ---------- Stage 2: run (this is the image that ships) ----------
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app
RUN apt-get update && apt-get install -y --no-install-recommends openssl ca-certificates \
    && rm -rf /var/lib/apt/lists/*
# node_modules stays complete on purpose: "prisma migrate deploy" and the seed need the prisma tools.
COPY --from=build --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app/dist ./dist
COPY --from=build --chown=node:node /app/prisma ./prisma
# src is small; the seed and make-admin scripts import from it
COPY --from=build --chown=node:node /app/src ./src
COPY --from=build --chown=node:node /app/prisma.config.ts /app/package.json ./
USER node
EXPOSE 3000
# 1) create/update the tables (safe to repeat)  2) start the API
CMD ["sh", "-c", "npx prisma migrate deploy && node dist/index.js"]
