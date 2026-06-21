#!/usr/bin/env bash
set -euo pipefail

PROJECT_NAME="${CLOUDFLARE_PAGES_PROJECT:-showmeyyhou}"
PRODUCTION_BRANCH="${CLOUDFLARE_PAGES_BRANCH:-main}"

npx wrangler pages project create "$PROJECT_NAME" --production-branch "$PRODUCTION_BRANCH"
