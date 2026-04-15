#!/bin/zsh
set -euo pipefail

ROOT_DIR="$(cd "$(dirname "$0")/.." && pwd)"
cd "$ROOT_DIR"

RENDERER_URL="${KT4_RENDERER_DEV_URL:-${KT3_RENDERER_DEV_URL:-http://127.0.0.1:3230}}"
CDP_PORT="${KT4_REMOTE_DEBUGGING_PORT:-${KT3_REMOTE_DEBUGGING_PORT:-9222}}"

echo "[kt4-desktop-client] building main/preload for debug..."
npm run build:packages
npm run build -w @kt4/desktop-main
npm run build -w @kt4/desktop-preload

echo "[kt4-desktop-client] starting Electron debug runtime"
echo "  renderer: ${RENDERER_URL}"
echo "  cdp:      http://127.0.0.1:${CDP_PORT}/json/list"

KT4_RENDERER_DEV_URL="${RENDERER_URL}" \
KT3_RENDERER_DEV_URL="${RENDERER_URL}" \
KT4_REMOTE_DEBUGGING_PORT="${CDP_PORT}" \
KT3_REMOTE_DEBUGGING_PORT="${CDP_PORT}" \
npx electron apps/desktop-main/dist/index.js
