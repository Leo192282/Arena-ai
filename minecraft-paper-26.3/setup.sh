#!/usr/bin/env bash
# Setup PaperMC 26.3: siapkan Java 25 (jika belum ada) dan unduh paper.jar terbaru.
# Jalankan: bash setup.sh
set -euo pipefail
cd "$(dirname "$0")"

VERSION="26.3"
API="https://fill.papermc.io/v3/projects/paper/versions/${VERSION}/builds/latest"

# 1. Java 25
if ! command -v java >/dev/null 2>&1; then
  echo "Java tidak ditemukan. Menyiapkan Java 25 lewat Python venv (.venv)..."
  command -v python3 >/dev/null || { echo "python3 belum terpasang."; exit 1; }
  [ -d .venv ] || python3 -m venv .venv
  .venv/bin/pip install -q -r requirements.txt
fi

# 2. paper.jar
command -v curl >/dev/null || { echo "curl belum terpasang."; exit 1; }
command -v python3 >/dev/null || { echo "python3 belum terpasang."; exit 1; }
if [ -f paper.jar ]; then echo "paper.jar sudah ada, dilewati."; else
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
  GOT="$(python3 -c 'import hashlib;print(hashlib.sha256(open("paper.jar","rb").read()).hexdigest())')"
  if [ "$GOT" != "$SHA256" ]; then
    echo "Checksum tidak cocok! paper.jar dihapus."; rm -f paper.jar; exit 1
  fi
  echo "Checksum OK."
fi
echo "Selesai. Jalankan ./start.sh (atau ./start-with-playit.sh sekalian tunnel playit)."
