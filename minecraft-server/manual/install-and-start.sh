#!/usr/bin/env bash
# Install PaperMC terbaru + jalankan server (mode manual, TANPA Docker)
# Syarat: Java 21+ (cek: java -version), curl, python3
#
# Pakai:
#   ./install-and-start.sh                 # versi terbaru
#   MC_VERSION=1.21.4 ./install-and-start.sh
#   MEMORY=4G ./install-and-start.sh       # RAM lebih besar
set -euo pipefail

cd "$(dirname "$0")"
MEMORY="${MEMORY:-2G}"
API="https://api.papermc.io/v2/projects/paper"

command -v java >/dev/null 2>&1 || { echo "❌ Java tidak ditemukan. Install Java 21 dulu, contoh: sudo apt install -y openjdk-21-jre-headless"; exit 1; }
command -v curl >/dev/null 2>&1 || { echo "❌ curl tidak ditemukan."; exit 1; }
command -v python3 >/dev/null 2>&1 || { echo "❌ python3 tidak ditemukan (dipakai untuk membaca API PaperMC)."; exit 1; }

JAVA_MAJOR=$(java -version 2>&1 | head -n1 | sed -E 's/.*version "([0-9]+).*/\1/')
if [ "${JAVA_MAJOR:-0}" -lt 21 ] 2>/dev/null; then
  echo "⚠️  Java kamu versi $JAVA_MAJOR — Paper terbaru butuh Java 21+. Server mungkin gagal jalan."
fi

echo "🔎 Mengambil daftar versi PaperMC..."
VERSIONS_JSON=$(curl -fsSL "$API")
if [ -n "${MC_VERSION:-}" ]; then
  PAPER_VERSION="$MC_VERSION"
else
  PAPER_VERSION=$(printf '%s' "$VERSIONS_JSON" | python3 -c "import sys,json;print(json.load(sys.stdin)['versions'][-1])")
fi
echo "📌 Versi Minecraft: $PAPER_VERSION"

echo "🔎 Mengambil build terbaru..."
BUILDS_JSON=$(curl -fsSL "$API/versions/$PAPER_VERSION/builds")
BUILD=$(printf '%s' "$BUILDS_JSON" | python3 -c "import sys,json;print(json.load(sys.stdin)['builds'][-1])")
JAR_NAME=$(printf '%s' "$BUILDS_JSON" | python3 -c "import sys,json;d=json.load(sys.stdin);print(d['builds'][-1]['downloads']['application']['name'])")
echo "📌 Build: $BUILD  ($JAR_NAME)"

if [ ! -f "$JAR_NAME" ]; then
  echo "⬇️  Mengunduh $JAR_NAME ..."
  curl -fL -o "$JAR_NAME" "$API/versions/$PAPER_VERSION/builds/$BUILD/downloads/$JAR_NAME"
fi
ln -sf "$JAR_NAME" paper.jar

# Config bawaan sudah ada di folder ini (server.properties, eula.txt, config/*).
# Jika tidak ada (mis. kamu hanya menyalin script-nya), Paper akan membuat default saat pertama jalan.
mkdir -p config plugins
[ -f eula.txt ] || printf '#By changing the setting below to TRUE you are indicating your agreement to our EULA (https://aka.ms/MinecraftEULA).\neula=true\n' > eula.txt

echo "✅ Siap. Menjalankan server dengan RAM $MEMORY ..."
echo "   Tekan Ctrl+C untuk berhenti (ketik 'stop' di console untuk shutdown bersih)."
exec java -Xms"$MEMORY" -Xmx"$MEMORY" \
  -XX:+UseG1GC -XX:+ParallelRefProcEnabled -XX:MaxGCPauseMillis=200 \
  -XX:+UnlockExperimentalVMOptions -XX:+DisableExplicitGC \
  -XX:G1NewSizePercent=30 -XX:G1MaxNewSizePercent=40 \
  -XX:G1HeapRegionSize=8M -XX:G1ReservePercent=20 -XX:G1HeapWastePercent=5 \
  -jar paper.jar nogui
