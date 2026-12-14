#!/usr/bin/env bash
set -Eeuo pipefail

BASE_URL="${BASE_URL:-http://localhost:3000}"
WORKER_URL="${WORKER_URL:-http://localhost:3020}"

echo "===== API LIVENESS ====="
curl -fsS --max-time 15 "$BASE_URL/health" | jq .

echo "===== API READINESS ====="
curl -fsS --max-time 15 "$BASE_URL/health/ready" | jq .

echo "===== WORKER HEALTH ====="
curl -fsS --max-time 15 "$WORKER_URL/health" | jq .

echo "===== SHOP GRAPHQL ====="
curl -fsS --max-time 15 "$BASE_URL/shop-api" \
    -H 'Content-Type: application/json' \
    --data '{"query":"{ activeChannel { code } }"}' |
    jq -e '.data.activeChannel.code'

echo "===== DASHBOARD ====="
curl -fsSL --max-time 15 \
    -o /dev/null \
    -w 'HTTP %{http_code}\n' \
    "$BASE_URL/dashboard"

echo "[PASS] Backend smoke tests completed"
