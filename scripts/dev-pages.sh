#!/usr/bin/env bash
set -euo pipefail

npm run build
npx wrangler pages dev frontend/dist \
  --compatibility-date 2026-06-18 \
  --compatibility-flags nodejs_compat \
  --port "${PORT:-8788}"
