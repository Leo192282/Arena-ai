#!/usr/bin/env bash
# Setup PaperMC 26.4 server (download JAR terbaru dari PaperMC, verifikasi SHA-256).
# Jalankan: bash setup.sh
set -euo pipefail

VERSION="26.4"
API="https://fill.papermc.io/v3/projects/paper/versions/${VERSION}/builds/latest"

command -v curl >/dev/null || { echo "curl belum terpasang."; exit 1; }
command -v python3 >/dev/null || { echo "python3 belum terpasang."; exit 1; }
command -v java >/dev/null || echo "PERINGATAN: Java belum terpasang. Paper 26.x butuh Java 25."

echo "Mengambil info build Paper ${VERSION}..."
INFO="$(curl -fsSL "$API")"
read -r URL SHA256 BUILD < <(python3 - "$INFO" <<'PY'
import json, sys
d = json.loads(sys.argv[1])
dl = d["downloads"]["server:default"]
print(dl["url"], dl["checksums"]["sha256"], d.get("id", "?"))
PY
)

echo "Mengunduh paper-${VERSION} build ${BUILD}..."
curl -fL --progress-bar -o paper.jar "$URL"

GOT="$(python3 -c 'import hashlib,sys;print(hashlib.sha256(open("paper.jar","rb").read()).hexdigest())')"
if [ "$GOT" != "$SHA256" ]; then
  echo "Checksum tidak cocok! Hapus paper.jar dan coba lagi."
  rm -f paper.jar
  exit 1
fi
echo "Checksum OK. paper.jar siap."
echo "Jalankan ./start.sh untuk menyalakan server pertama kali (lalu setujui eula.txt)."
