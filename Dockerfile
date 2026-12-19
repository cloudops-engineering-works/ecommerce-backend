# ---- Build stage ----
FROM node:24-slim AS build

WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY . .

# Temporary configuration for Vendure dashboard compilation.
# Runtime database settings are supplied by Kubernetes.
RUN APP_ENV=dev \
    DB_HOST=127.0.0.1 \
    DB_PORT=5432 \
    DB_NAME=build_placeholder \
    DB_USERNAME=build_placeholder \
    DB_PASSWORD=build_placeholder \
    DB_SCHEMA=public \
    DB_SSL_MODE=disable \
    npm run build

RUN test -f dist/index.js \
    && test -f dist/index-worker.js \
    && test -f dist/migration-runner.js

# ---- Production dependencies ----
FROM node:24-slim AS dependencies

WORKDIR /app

COPY package.json package-lock.json ./

RUN npm ci --omit=dev \
    && npm cache clean --force

# ---- Runtime stage ----
FROM node:24-slim AS runtime

ENV NODE_ENV=production \
    PORT=3000 \
    WORKER_HEALTH_PORT=3020

WORKDIR /app

RUN apt-get update \
    && apt-get install -y --no-install-recommends \
        ca-certificates \
        tini \
    && rm -rf /var/lib/apt/lists/*

COPY --from=dependencies /app/node_modules ./node_modules
COPY --from=build /app/dist ./dist

COPY package.json ./
COPY static ./static

RUN mkdir -p \
        static/assets \
        static/email/test-emails \
    && chown -R node:node static

USER node

EXPOSE 3000 3020

STOPSIGNAL SIGTERM

ENTRYPOINT ["/usr/bin/tini", "--"]

CMD ["node", "dist/index.js"]
