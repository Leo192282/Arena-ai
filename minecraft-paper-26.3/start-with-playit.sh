#!/usr/bin/env bash
# Menjalankan playit agent (background) + server Paper 26.3 (foreground) sekaligus.
# RAM server bisa diatur: XMS=2G XMX=2G ./start-with-playit.sh
cd "$(dirname "$0")"

./tunnel.sh > playit.log 2>&1 &
PLAYIT_PID=$!
trap 'kill "$PLAYIT_PID" 2>/dev/null' EXIT INT TERM

sleep 2
echo "=== playit agent jalan (PID $PLAYIT_PID, log: playit.log) ==="
cat playit.log 2>/dev/null || true
echo "=== Menjalankan server Paper 26.3 (Ctrl+C untuk berhenti) ==="

./start.sh
EXIT_CODE=$?
kill "$PLAYIT_PID" 2>/dev/null || true
exit "$EXIT_CODE"
