#!/usr/bin/env bash
# Setup playit agent di terminal Linux mesin yang menjalankan server.
# Jalankan di komputermu/VPS (bukan di Arena):  ./setup-playit.sh
# Pertama kali agent berjalan, terminal akan mencetak link/kode claim —
# buka link itu selagi sudah login di playit.gg, lalu sahkan agent-nya.
set -euo pipefail
cd "$(dirname "$0")"

if command -v playit >/dev/null 2>&1; then
  if systemctl is-active --quiet playit 2>/dev/null; then
    echo "playit service sudah jalan di background."
    echo "Kalau agent belum muncul online di https://playit.gg/account/agents , jalankan: playit setup"
    exit 0
  fi
  echo "playit sudah terpasang — menjalankan agent (link claim muncul di terminal bila pertama kali):"
  exec playit
fi

echo "playit belum terpasang — mengunduh binary resmi (playit-linux) lewat tunnel.sh lalu menjalankannya..."
exec ./tunnel.sh
