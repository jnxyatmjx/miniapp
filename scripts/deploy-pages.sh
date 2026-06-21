#!/usr/bin/env bash
set -euo pipefail

PROJECT_NAME="${CLOUDFLARE_PAGES_PROJECT:-showmeyyhou}"

npm run build
npm run build:functions
npx wrangler pages deploy frontend/dist --project-name "$PROJECT_NAME"
