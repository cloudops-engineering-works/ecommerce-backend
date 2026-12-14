#!/usr/bin/env bash
set -Eeuo pipefail
umask 077

cd "$(dirname "${BASH_SOURCE[0]}")/.."

if [[ -e .env ]]; then
    echo "[INFO] Existing .env preserved"
    exit 0
fi

cat > .env <<ENV
APP_ENV=dev
NODE_ENV=development
PORT=3000
WORKER_HEALTH_PORT=3020

DB_HOST=localhost
DB_PORT=5432
DB_NAME=ecommerce
DB_SCHEMA=public
DB_USERNAME=ecommerce
DB_PASSWORD=$(openssl rand -hex 24)
DB_SSL_MODE=disable
DB_POOL_SIZE=4

SUPERADMIN_USERNAME=superadmin
SUPERADMIN_PASSWORD=$(openssl rand -hex 24)
COOKIE_SECRET=$(openssl rand -hex 32)

STOREFRONT_URL=http://localhost:3001
CORS_ORIGINS=http://localhost:3001

AWS_REGION=eu-north-1
S3_BUCKET=
ENV

chmod 600 .env

echo "[PASS] Local environment generated"
