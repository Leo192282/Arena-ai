#!/usr/bin/env bash
# ─────────────────────────────────────────────────────────────────────────────
# setup-sandbox-tools.sh — pasang alat render (ffmpeg, ffprobe, chromium) untuk
# skill "creative-aldi-stickman-animation" di lingkungan TERBATAS yang hanya bisa
# mengakses github.com / codeload / api.github.com / registry.npmjs.org / pypi.org /
# files.pythonhosted.org (mis. sandbox Arena).
#
# ⚠️ DI KOMPUTER NORMAL JANGAN PAKAI INI — pakai sumber resmi:
#     python install.py --yes --system-deps     # FFmpeg/Node dari winget/brew/apt
#     python -m playwright install chromium     # installer resmi Playwright
#   Skrip ini hanya ada karena host resmi (deb.debian.org, cdn.playwright.dev,
#   playwright.azureedge.net, storage.googleapis.com, aset unduhan GitHub) diblokir.
#
# Sumber yang dipakai skrip ini:
#   ffmpeg  : binari statis resmi dari paket PyPI `imageio-ffmpeg`
#   ffprobe : DIKOMPILASI dari source resmi FFmpeg (github.com/FFmpeg/FFmpeg, tag n7.1)
#   chromium: build `@sparticuz/chromium` dari registry npm resmi — BUILD PIHAK KETIGA
#             (bukan rilis resmi Playwright/Google), dipakai atas persetujuan user pada
#             2026-12-22. Ganti dengan `playwright install chromium` bila host resmi bisa.
#
# Pakai:  bash setup-sandbox-tools.sh [--skill-dir PATH] [--keep-build]
# ─────────────────────────────────────────────────────────────────────────────
set -uo pipefail
ROOT="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
BIN="$ROOT/tools/bin"
CHRM="$ROOT/tools/chromium"
SKILL_DIR="${SKILL_DIR:-$ROOT/.claude/skills/creative-aldi-stickman-animation}"
FFMPEG_TAG=n7.1
CHROMIUM_PKG=@sparticuz/chromium@158.0.1
KEEP_BUILD=0
for a in "$@"; do
  case "$a" in
    --skill-dir) shift; SKILL_DIR="$1" ;;
    --keep-build) KEEP_BUILD=1 ;;
  esac
done
mkdir -p "$BIN"

echo "═══ [1/3] ffmpeg (binari resmi dari PyPI: imageio-ffmpeg) ═══"
VPY="$SKILL_DIR/.venv/bin/python"
[[ -x "$VPY" ]] || VPY="$(command -v python3)"
"$VPY" -c "import imageio_ffmpeg" 2>/dev/null || "$VPY" -m pip install --quiet imageio-ffmpeg
FFEXE=$("$VPY" -c "import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())")
cp -f "$FFEXE" "$BIN/ffmpeg" && chmod +x "$BIN/ffmpeg"
"$BIN/ffmpeg" -version | head -n 1

echo -e "\n═══ [2/3] ffprobe (build dari source resmi FFmpeg $FFMPEG_TAG) ═══"
if [[ -x "$BIN/ffprobe" ]]; then
  echo "sudah ada: $("$BIN/ffprobe" -version | head -n1)"
else
  B="$ROOT/build-ffprobe"; mkdir -p "$B"; cd "$B"
  [[ -d FFmpeg/.git ]] || git clone --quiet --depth 1 --branch "$FFMPEG_TAG" https://github.com/FFmpeg/FFmpeg.git
  cd FFmpeg || exit 3
  ./configure --disable-doc --disable-ffmpeg --disable-x86asm --disable-autodetect \
              --disable-network --disable-iconv --disable-lzma --disable-bzlib \
              --disable-zlib --disable-debug --enable-small >/tmp/ffprobe-configure.log 2>&1 || {
    echo "configure GAGAL — lihat /tmp/ffprobe-configure.log"; exit 4; }
  make -j"$(nproc 2>/dev/null || echo 2)" ffprobe >/tmp/ffprobe-make.log 2>&1 || {
    echo "make GAGAL — lihat /tmp/ffprobe-make.log"; exit 5; }
  if [[ -x ./ffprobe ]]; then SRC=./ffprobe; else SRC=./ffprobe_g; fi
  cp -f "$SRC" "$BIN/ffprobe" && chmod +x "$BIN/ffprobe"
  "$BIN/ffprobe" -version | head -n 1
  [[ $KEEP_BUILD -eq 1 ]] || { cd "$ROOT"; rm -rf "$B"; }
fi

echo -e "\n═══ [3/3] chromium (npm resmi: @sparticuz/chromium — build pihak ketiga) ═══"
if [[ -x "$CHRM/chromium" ]]; then
  echo "sudah ada"
else
  B="$ROOT/build-chromium"; mkdir -p "$B"; cd "$B"
  npm pack "$CHROMIUM_PKG" --silent >/dev/null 2>&1
  TG=$(ls sparticuz-chromium-*.tgz | head -n1)
  [[ -n "$TG" ]] || { echo "npm pack GAGAL (registry npm tidak bisa diakses?)"; exit 6; }
  rm -rf x out && mkdir -p x out && tar xf "$TG" -C x
  node --input-type=module -e '
    import fs from "fs"; import zlib from "zlib";
    for (const [src,dst] of [["chromium.br","chromium"],["al2023.tar.br","al2023.tar"],
                             ["swiftshader.tar.br","swiftshader.tar"],["fonts.tar.br","fonts.tar"]]) {
      const p="x/package/bin/"+src; if(!fs.existsSync(p)) continue;
      fs.writeFileSync("out/"+dst, zlib.brotliDecompressSync(fs.readFileSync(p)));
    }' || { echo "dekompresi brotli GAGAL"; exit 7; }
  cd out
  for t in al2023 swiftshader fonts; do [[ -f $t.tar ]] && tar xf $t.tar; done
  mkdir -p "$CHRM" && cp -f chromium "$CHRM/" && rm -f chromium
  cp -rf lib libEGL.so libGLESv2.so libvk_swiftshader.so fonts fonts.conf "$CHRM"/ 2>/dev/null
  chmod +x "$CHRM/chromium"
  cd "$ROOT"; [[ $KEEP_BUILD -eq 1 ]] || rm -rf "$B"
fi
cat > "$BIN/chromium" <<EOF
#!/bin/sh
# Pembungkus: set LD_LIBRARY_PATH ke pustaka yang dibundel, lalu jalankan Chromium.
D="$CHRM"
export LD_LIBRARY_PATH="\$D/lib:\$D\${LD_LIBRARY_PATH:+:\$LD_LIBRARY_PATH}"
exec "\$D/chromium" "\$@"
EOF
chmod +x "$BIN/chromium"
"$BIN/chromium" --version | head -n 1

echo -e "\n═══ Verifikasi ═══"
echo "Tambahkan ke PATH:  export PATH=\"$BIN:\$PATH\""
echo "Atau biarkan .claude/settings.json yang menyetelnya (sudah disiapkan)."
[[ -x "$VPY" ]] && env PATH="$BIN:/usr/local/bin:/usr/bin:/bin" CHROME_PATH="$BIN/chromium" \
  "$VPY" "$SKILL_DIR/scripts/sa.py" check --test
