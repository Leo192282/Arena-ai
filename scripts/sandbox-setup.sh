#!/usr/bin/env bash
# Setup kanal render di sandbox tanpa akses apt / CDN Playwright.
# Aman dijalankan berulang (idempotent). Semua unduhan dari sumber resmi:
#   - FFmpeg  : wheel PyPI resmi `imageio-ffmpeg` (build FFmpeg 9.x)
#   - FFprobe : paket npm resmi `@ffprobe-installer/ffprobe`
#   - Chromium: paket npm resmi `@sparticuz/chromium` (headless shell + SwiftShader)
# Hasil: ~/.local/bin/{ffmpeg,ffprobe} dan ~/.local/share/sa-sandbox/ (chrome + lib).
set -euo pipefail

DEST="${SA_SANDBOX_DIR:-$HOME/.local/share/sa-sandbox}"
BIN="$HOME/.local/bin"
mkdir -p "$DEST/lib" "$BIN"

need() { [[ -x "$1" ]] || return 0; [[ -n "${1:-}" ]]; }
if [[ ! -x "$BIN/ffmpeg" || ! -x "$BIN/ffprobe" || ! -x "$DEST/chrome" ]]; then
  echo "→ mengunduh dependensi…"
  TMP="$(mktemp -d)"
  python3 -m pip download imageio-ffmpeg --no-deps -d "$TMP/whl" >/dev/null
  python3 - "$TMP" "$BIN" <<'PY'
import sys, zipfile, glob, os, stat
tmp, bindir = sys.argv[1], sys.argv[2]
whl = glob.glob(os.path.join(tmp, 'whl', 'imageio_ffmpeg-*.whl'))[0]
z = zipfile.ZipFile(whl)
name = [n for n in z.namelist() if '/binaries/ffmpeg-linux' in n][0]
open(os.path.join(bindir, 'ffmpeg'), 'wb').write(z.read(name))
os.chmod(os.path.join(bindir, 'ffmpeg'), 0o755)
PY
  ( cd "$TMP" && npm init -y >/dev/null 2>&1 \
    && npm i -s @ffprobe-installer/ffprobe @sparticuz/chromium >/dev/null )
  cp "$TMP/node_modules/@ffprobe-installer/linux-x64/ffprobe" "$BIN/ffprobe"
  chmod 755 "$BIN/ffprobe"
  cp "$TMP/node_modules/@sparticuz/chromium/bin/"*.br "$TMP/"
  node - "$TMP" <<'JS'
const { brotliDecompressSync } = require('zlib'); const fs = require('fs'); const path = require('path');
const tmp = process.argv[2];
for (const f of fs.readdirSync(tmp).filter(f => f.endsWith('.br'))) {
  fs.writeFileSync(path.join(tmp, f.replace('.br', '')), brotliDecompressSync(fs.readFileSync(path.join(tmp, f))));
}
JS
  # versi paket baru mengirim binary mentah (chromium), versi lama mengirim chromium.tar
  if [[ -f "$TMP/chromium.tar" ]]; then
    tar -xf "$TMP/chromium.tar" -C "$DEST"      # → $DEST/chromium
    mv "$DEST/chromium" "$DEST/chrome" 2>/dev/null || true
  else
    cp "$TMP/chromium" "$DEST/chrome"
  fi
  tar -xf "$TMP/swiftshader.tar" -C "$DEST"     # libEGL/libGLESv2/libvk_swiftshader
  tar -xf "$TMP/fonts.tar" -C "$DEST" 2>/dev/null || true
  mkdir -p "$TMP/al" && tar -xf "$TMP/al2023.tar" -C "$TMP/al"
  cp "$TMP"/al/lib/*.so* "$DEST/lib/"           # libnss3, libnspr4, dst.
  chmod 755 "$DEST/chrome"
  rm -rf "$TMP"
fi

cat > "$DEST/env.sh" <<EOF
# sumber: source "$DEST/env.sh"
export CHROME_PATH="$DEST/chrome"
export LD_LIBRARY_PATH="$DEST/lib\${LD_LIBRARY_PATH:+:\$LD_LIBRARY_PATH}"
export FONTCONFIG_PATH="$DEST"
EOF

echo "OK tools siap:"
"$BIN/ffmpeg" -version | head -1
"$BIN/ffprobe" -version | head -1
echo "chromium: $DEST/chrome"
echo "pakai: source \"$DEST/env.sh\" && python3 .claude/skills/creative-aldi-stickman-animation/scripts/sa.py check --test"
