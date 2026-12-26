#!/usr/bin/env bash
# install-runtime.sh — install the runtime both video skills need, using only
# GitHub / npm / PyPI (apt and the Playwright CDN are usually blocked in sandboxes).
#
#   bash skills/install-runtime.sh          # install / repair
#   bash skills/install-runtime.sh --check  # only report what is present
#
# Builds: ffmpeg + ffprobe, numpy/Pillow/scipy/soundfile, skia-python (+ a libGL
# shim), sherpa-onnx, Chromium with SwiftShader WebGL wired into Playwright, fonts.
# Safe to re-run. Needs sudo for the system library / font steps.
set -uo pipefail

CHECK_ONLY=0; [ "${1:-}" = "--check" ] && CHECK_ONLY=1
TMP=$(mktemp -d /tmp/skillrt.XXXXXX)
SUDO=""; command -v sudo >/dev/null && sudo -n true 2>/dev/null && SUDO="sudo"
PYSITE=$(python3 -c 'import site;print(site.getsitepackages()[0])' 2>/dev/null || echo /usr/local/lib/python3/dist-packages)
PWVER=$(npm ls -g playwright --depth=0 2>/dev/null | grep -o 'playwright@[0-9.]*' | head -1 | cut -d@ -f2)
PWCACHE="$HOME/.cache/ms-playwright"
ok(){ printf '  \033[32mok\033[0m   %s\n' "$1"; }
bad(){ printf '  \033[31mmiss\033[0m %s\n' "$1"; }
step(){ printf '\n== %s ==\n' "$1"; }

if [ "$CHECK_ONLY" = 1 ]; then
  step "runtime check"
  node -e 'process.exit(+process.versions.node.split(".")[1]>=6?0:1)' 2>/dev/null && ok "node $(node -v)" || bad "node >= 22.6"
  command -v ffmpeg  >/dev/null && ok "ffmpeg $(ffmpeg -version | head -1 | cut -d' ' -f3)" || bad ffmpeg
  command -v ffprobe >/dev/null && ok "ffprobe" || bad ffprobe
  for m in numpy PIL scipy soundfile skia sherpa_onnx; do
    python3 -c "import $m" 2>/dev/null && ok "python $m" || bad "python $m"
  done
  ls "$PWCACHE"/chromium-*/chrome-linux64/chrome >/dev/null 2>&1 && ok "playwright chromium" || bad "playwright chromium"
  [ "$(find /usr/share/fonts -name '*.ttf' 2>/dev/null | wc -l)" -gt 0 ] && ok "fonts" || bad fonts
  exit 0
fi

step "1/7 python packages (PyPI)"
python3 -m pip install -q --break-system-packages numpy Pillow scipy soundfile imageio-ffmpeg skia-python sherpa-onnx 2>/dev/null \
  || python3 -m pip install -q numpy Pillow scipy soundfile imageio-ffmpeg skia-python sherpa-onnx
ok "numpy/Pillow/scipy/soundfile/skia/sherpa-onnx"

step "2/7 ffmpeg + ffprobe (no apt: binaries from PyPI and npm)"
FF=$(python3 -c 'import imageio_ffmpeg;print(imageio_ffmpeg.get_ffmpeg_exe())')
$SUDO ln -sf "$FF" /usr/local/bin/ffmpeg
if ! command -v ffprobe >/dev/null; then
  ( cd "$TMP" && mkdir -p ffp && cd ffp && npm i -s ffprobe-static >/dev/null 2>&1 \
    && $SUDO ln -sf "$TMP/ffp/node_modules/ffprobe-static/bin/linux/x64/ffprobe" /usr/local/bin/ffprobe )
fi
command -v ffmpeg >/dev/null && command -v ffprobe >/dev/null && ok "ffmpeg + ffprobe on PATH" || bad "ffmpeg/ffprobe"

step "3/7 Chromium bundle from npm (@sparticuz/chromium)"
if [ ! -x "$TMP/chromium" ]; then
  ( cd "$TMP" && mkdir -p cd && cd cd && npm i -s @sparticuz/chromium >/dev/null 2>&1 \
    && node -e "require('@sparticuz/chromium').default.executablePath().then(()=>{}).catch(e=>{console.error(e.message);process.exit(1)})" )
fi
CHROME="/tmp/chromium"; [ -x "$CHROME" ] || CHROME="$TMP/chromium"
ANGLE="$(dirname "$CHROME")"   # @sparticuz extracts libEGL/libGLESv2/swiftshader next to the binary
[ -x "$CHROME" ] && ok "chromium $($CHROME --version 2>/dev/null | head -1)" || { bad "chromium"; exit 1; }

step "4/7 system libs (NSS for Chromium, ANGLE EGL for skia, libGL shim)"
LIBDIR=/usr/lib/x86_64-linux-gnu
if [ -n "$SUDO" ]; then
  # NSS/nspr + expat: Chromium needs them, ship in the @sparticuz al2023 bundle
  node -e "
    const fs=require('fs'),zlib=require('zlib');
    const p='$TMP/cd/node_modules/@sparticuz/chromium/bin/al2023.tar.br';
    fs.writeFileSync('$TMP/al2023.tar', zlib.brotliDecompressSync(fs.readFileSync(p)));
  " && mkdir -p "$TMP/al2023" && tar xf "$TMP/al2023.tar" -C "$TMP/al2023"
  $SUDO cp -n "$TMP/al2023/lib/"*.so* "$LIBDIR/" 2>/dev/null
  # ANGLE EGL/GLESv2 (from the chromium bundle) so skia-python can load
  $SUDO cp -f "$ANGLE/libEGL.so"    "$LIBDIR/libEGL.so.1"
  $SUDO cp -f "$ANGLE/libGLESv2.so" "$LIBDIR/libGLESv2.so.2"
  # skia also links desktop GL; provide a no-op shim (raster rendering never calls it)
  if ! ls "$LIBDIR"/libGL.so.1 >/dev/null 2>&1; then
    SKIA=$(python3 -c 'import skia,os;print(os.path.join(os.path.dirname(skia.__file__),"..","skia.cpython-311-x86_64-linux-gnu.so"))' 2>/dev/null)
    SKIA=$(find / -name 'skia.cpython-*.so' 2>/dev/null | head -1)
    objdump -T "$SKIA" | grep '\*UND\*' | grep -oE '(gl|glX|egl)[A-Za-z0-9_]+$' | sort -u > "$TMP/glsyms.txt"
    { echo '#include <stddef.h>'; while read -r s; do [ -n "$s" ] && echo "void $s(void) { }"; done < "$TMP/glsyms.txt"; } > "$TMP/glstub.c"
    gcc -shared -fPIC -Wl,-soname,libGL.so.1 -o "$TMP/libGL.so.1" "$TMP/glstub.c"
    $SUDO cp -f "$TMP/libGL.so.1" "$LIBDIR/libGL.so.1"
  fi
  # fonts: the image ships none, canvas text would be blank
  node -e "
    const fs=require('fs'),zlib=require('zlib');
    const p='$TMP/cd/node_modules/@sparticuz/chromium/bin/fonts.tar.br';
    fs.writeFileSync('$TMP/fonts.tar', zlib.brotliDecompressSync(fs.readFileSync(p)));
  " && mkdir -p "$TMP/fontsx" && tar xf "$TMP/fonts.tar" -C "$TMP/fontsx" \
    && $SUDO cp -rn "$TMP/fontsx/fonts"/* /usr/share/fonts/ 2>/dev/null
  [ -f "$TMP/fontsx/fonts.conf" ] && $SUDO cp -f "$TMP/fontsx/fonts.conf" /etc/fonts/local.conf 2>/dev/null
  ok "system libs + $(find /usr/share/fonts -name '*.ttf' 2>/dev/null | wc -l) fonts"
else
  bad "no sudo: skipped system libs (skia and Chromium may not start)"
fi

step "5/7 Playwright + Chromium wired into its cache path"
npm ls -g playwright >/dev/null 2>&1 || npm i -g -s playwright >/dev/null 2>&1
PWVER=$(npm ls -g playwright --depth=0 2>/dev/null | grep -o 'playwright@[0-9.]*' | head -1 | cut -d@ -f2)
PWMAJ=$(echo "${PWVER:-1.66.1}" | cut -d. -f1-2)
EXPECT=$(node -e "const{chromium}=require('$(npm root -g)/playwright');console.log(chromium.executablePath())" 2>/dev/null)
SHELL_EXPECT="$PWCACHE/chromium_headless_shell-$(echo "$EXPECT" | grep -o 'chromium-[0-9]*' | cut -d- -f2)/chrome-headless-shell-linux64/chrome-headless-shell"
for dest in "$EXPECT" "$SHELL_EXPECT"; do
  mkdir -p "$(dirname "$dest")"
  [ -x "$dest" ] || cp "$CHROME" "$dest"
  chmod +x "$dest"
  # SwiftShader/ANGLE must sit next to the binary or WebGL silently disappears
  cp -f "$ANGLE/libEGL.so" "$ANGLE/libGLESv2.so" "$ANGLE/libvk_swiftshader.so" "$ANGLE/libvulkan.so.1" "$ANGLE/vk_swiftshader_icd.json" "$(dirname "$dest")/" 2>/dev/null
done
ok "playwright $PWVER -> $EXPECT"

step "6/7 vendored kit deps (three.js r160 + toon.ts)"
KIT="$(cd "$(dirname "$0")/cartoon-audio-short/kit" && pwd)"
mkdir -p "$KIT/vendor"
[ -f "$KIT/vendor/three.module.js" ] || ( cd "$TMP" && npm pack --silent three@0.160.0 >/dev/null 2>&1 && tar xzf three-0.160.0.tgz && cp package/build/three.module.js "$KIT/vendor/" )
[ -f "$KIT/vendor/toon.ts" ] || ( git clone -q --depth 1 https://github.com/mromidev/claude-animated-shorts "$TMP/_cas" && cp "$TMP/_cas/templates/bridge/toon.ts" "$KIT/vendor/" )
[ -f "$KIT/vendor/three.module.js" ] && [ -f "$KIT/vendor/toon.ts" ] && ok "three.js + toon.ts vendored in kit/vendor" || bad "kit vendor files"

step "7/7 verification"
python3 - <<'EOF' && ok "skia raster draw"
import skia
s = skia.Surface(64, 64); c = s.getCanvas(); c.clear(skia.Color(0,0,0))
c.drawCircle(32, 32, 20, skia.Paint(Color=skia.Color(255,0,0), AntiAlias=True))
assert s.makeImageSnapshot().width() == 64
EOF
cat > "$TMP/webgl.html" <<'EOF'
<html><body><script>
const gl=document.createElement('canvas').getContext('webgl2');
document.title = gl ? 'WEBGL2-OK' : 'NO-WEBGL';
</script></body></html>
EOF
mkdir -p "$TMP/pw/node_modules" && ln -sfn "$(npm root -g)/playwright" "$TMP/pw/node_modules/playwright"
cat > "$TMP/pw/check.mjs" <<'EOF'
import { chromium } from 'playwright';
const b = await chromium.launch({ args: ['--no-sandbox','--disable-dev-shm-usage','--use-angle=swiftshader','--enable-unsafe-swiftshader','--ignore-gpu-blocklist'] });
const p = await b.newPage(); await p.goto('file://' + process.env.PAGE);
console.log('WEBGL ' + (await p.title())); await b.close();
EOF
( cd "$TMP/pw" && PAGE="$TMP/webgl.html" node check.mjs 2>/dev/null | grep -q 'WEBGL2-OK' ) && ok "chromium WebGL2 (SwiftShader)" || bad "chromium WebGL2"
npm ls -g playwright >/dev/null 2>&1 && ok "playwright CLI $(npx playwright --version 2>/dev/null | awk '{print $2}')"

rm -rf "$TMP"
printf '\nDone. Missing anything above? re-run: bash %s\n' "$0"
