#!/bin/bash
# 샘플 CSV 업로드를 브라우저에서 확인한다. 기본은 가짜 AI 응답, --real은 실제(과금) 호출.
set -euo pipefail
cd "$(dirname "$0")/.."

REAL=false
[ "${1:-}" = "--real" ] && REAL=true
PORT="${PORT:-3123}"
URL="http://localhost:$PORT"

mkdir -p ~/.dev-browser/tmp
cp sample/kakao-sample.csv ~/.dev-browser/tmp/
echo "{\"url\":\"$URL\",\"real\":$REAL}" > ~/.dev-browser/tmp/e2e-config.json

if ! lsof -nP -iTCP:"$PORT" -sTCP:LISTEN >/dev/null; then
  LOG="$(mktemp)"
  node_modules/.bin/next dev -p "$PORT" >"$LOG" 2>&1 &
  SERVER_PID=$!
  trap 'kill "$SERVER_PID" 2>/dev/null; wait "$SERVER_PID" 2>/dev/null || true' EXIT
  curl -sf -o /dev/null --retry 30 --retry-connrefused --retry-delay 1 "$URL" || { cat "$LOG"; exit 1; }
fi

dev-browser --browser chat-e2e --headless --idle-timeout 30s --timeout 120 run scripts/e2e.mjs
