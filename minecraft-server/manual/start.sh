#!/usr/bin/env bash
# Jalankan server manual TANPA mengunduh ulang.
# Pakai: ./start.sh   atau   MEMORY=4G ./start.sh
set -euo pipefail
cd "$(dirname "$0")"
MEMORY="${MEMORY:-2G}"
[ -f paper.jar ] || { echo "❌ paper.jar belum ada. Jalankan dulu: ./install-and-start.sh"; exit 1; }
exec java -Xms"$MEMORY" -Xmx"$MEMORY" \
  -XX:+UseG1GC -XX:+ParallelRefProcEnabled -XX:MaxGCPauseMillis=200 \
  -XX:+UnlockExperimentalVMOptions -XX:+DisableExplicitGC \
  -XX:G1NewSizePercent=30 -XX:G1MaxNewSizePercent=40 \
  -XX:G1HeapRegionSize=8M -XX:G1ReservePercent=20 -XX:G1HeapWastePercent=5 \
  -jar paper.jar nogui
