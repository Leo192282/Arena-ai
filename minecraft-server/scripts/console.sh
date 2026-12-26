#!/usr/bin/env bash
# Masuk ke console RCON server yang sedang jalan (mode Docker).
# Contoh perintah di dalam console: op <username>, list, stop, save-all
# Keluar: Ctrl+P lalu Ctrl+Q (jangan Ctrl+C — itu mematikan server)
set -euo pipefail
cd "$(dirname "$0")/.."

# Baca password dari .env bila ada
if [ -f .env ]; then
  PW=$(grep -E '^RCON_PASSWORD=' .env | tail -n1 | cut -d= -f2- || true)
fi
PW="${PW:-ganti-password-rcon-ini}"
PORT="${RCON_PORT:-25575}"

if docker compose exec minecraft which rcon-cli >/dev/null 2>&1; then
  exec docker compose exec -it minecraft rcon-cli --host 127.0.0.1 --port 25575 --password "$PW"
else
  echo "ℹ️  rcon-cli tidak tersedia di image; memakai docker attach."
  echo "   Keluar dengan Ctrl+P lalu Ctrl+Q."
  exec docker attach minecraft-server
fi
