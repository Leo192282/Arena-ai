#!/usr/bin/env bash
# Render helper untuk sandbox Arena.
# Di sandbox ini unduhan Chrome dari remotion.media diblokir, jadi kita pakai
# Chromium headless dari paket npm @sparticuz/chromium (beserta library NSS-nya).
# Pemakaian: bash render-sandbox.sh still src/kelas.jsx Kelas out.png --gl=swangle --timeout=240000
set -euo pipefail

SKILL_DIR="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
TPL="$SKILL_DIR/template"
SETUP="${ARENA_CHROMIUM_SETUP:-/tmp/arena-chromium-setup}"
LIBS="${ARENA_CHROMIUM_LIBS:-/tmp/arena-chromium-libs}"

# 1) Siapkan Chromium headless (dari npm) + library sistem (libnspr4, libnss3, dst.)
if [ ! -f "$SETUP/package.json" ]; then
  echo "[sandbox] Menyiapkan @sparticuz/chromium..." >&2
  mkdir -p "$SETUP"
  (cd "$SETUP" && npm init -y >/dev/null 2>&1 && npm install --no-audit --no-fund @sparticuz/chromium >/dev/null)
fi
CHROME="$(cd "$SETUP" && node -e 'require("@sparticuz/chromium").default.executablePath().then(p=>console.log(p))')"
if [ ! -f "$LIBS/lib/libnss3.so" ]; then
  echo "[sandbox] Mengekstrak library Chromium..." >&2
  mkdir -p "$LIBS"
  (cd "$SETUP" && node -e '
const fs=require("fs"),zlib=require("zlib");
const b=fs.readFileSync("node_modules/@sparticuz/chromium/bin/al2023.tar.br");
fs.writeFileSync("al2023.tar", zlib.brotliDecompressSync(b));')
  tar -xf "$SETUP/al2023.tar" -C "$LIBS"
fi
export LD_LIBRARY_PATH="$LIBS/lib:${LD_LIBRARY_PATH:-}"

# 2) Dependensi template (remotion, three, react, ...)
if [ ! -d "$TPL/node_modules" ]; then
  echo "[sandbox] npm install template..." >&2
  (cd "$TPL" && npm install --no-audit --no-fund >/dev/null)
fi

# 3) Jalankan Remotion dengan browser dari sandbox
cd "$TPL"
exec npx remotion "$@" --browser-executable="$CHROME"
