#!/usr/bin/env bash
# Menjalankan playit agent untuk tunnel publik ke server (port 25565).
# Pertama kali dijalankan agent akan mencetak URL klaim — buka URL itu di browser,
# login/daftar di playit.gg, lalu buat tunnel TCP: 127.0.0.1 port 25565.
# Setelah itu agent langsung terhubung setiap kali script ini dijalankan.
set -euo pipefail
cd "$(dirname "$0")"

PLAYIT_VERSION="2.1.1"
case "$(uname -m)" in
  x86_64|amd64) ASSET="playit-linux-amd64" ;;
  aarch64|arm64) ASSET="playit-linux-aarch64" ;;
  armv7l) ASSET="playit-linux-armv7" ;;
  *) echo "Arsitektur $(uname -m) tidak didukung script ini. Unduh manual dari https://playit.gg/download"; exit 1 ;;
esac
BIN="tools/$ASSET"

if [ ! -x "$BIN" ]; then
  mkdir -p tools
  echo "Mengunduh playit agent ($ASSET v$PLAYIT_VERSION)..."
  URL="https://github.com/playit-cloud/playit-agent/releases/download/v${PLAYIT_VERSION}/${ASSET}"
  curl -fL --progress-bar -o "$BIN" "$URL" || {
    echo "Unduhan gagal. Unduh manual dari https://playit.gg/download lalu simpan sebagai $BIN"
    exit 1
  }
  chmod +x "$BIN"
fi

echo "Menjalankan playit agent..."
echo "(Pertama kali: buka URL klaim yang tercetak di bawah ini, login playit.gg, buat tunnel TCP ke 127.0.0.1:25565)"
exec "$BIN" "$@"
