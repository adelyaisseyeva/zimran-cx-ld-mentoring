#!/usr/bin/env bash
# Smoke test: build the image, start app + postgres, hit /health.
set -euo pipefail
cd "$(dirname "$0")/.."

cleanup() { docker compose -f docker-compose.smoke.yml down -v --remove-orphans >/dev/null 2>&1 || true; }
trap cleanup EXIT

echo "==> Building image and starting smoke stack..."
docker compose -f docker-compose.smoke.yml up -d --build

echo "==> Waiting for /health..."
for i in $(seq 1 30); do
  if curl -fsS http://localhost:8000/health >/dev/null 2>&1; then
    echo "✓ Smoke test passed: /health is up."
    exit 0
  fi
  sleep 2
done

echo "✗ Smoke test FAILED: /health did not respond within 60s." >&2
echo "--- app logs ---" >&2
docker compose -f docker-compose.smoke.yml logs app >&2
exit 1
