#!/bin/bash
# setup_runtime.sh - rebuild the Arena sandbox runtime for the 3D engineering
# video kit. Idempotent; run from anywhere:  bash local-runtime/setup_runtime.sh
# Why: only git-tracked repo files persist in Arena between turns, so the
# venv/stubs/fonts built in $HOME are lost when the sandbox home resets.
# This script recreates them at ~/.venvs/3dv (outside the repo on purpose:
# a venv is far too large to commit).
set -e
REPO="$(cd "$(dirname "$0")/.." && pwd)"
VENV="$HOME/.venvs/3dv"
echo "== venv (python3.11 + bpy 5.0.1 + pillow/numpy/ffmpeg/fonttools) =="
[ -d "$VENV/bin" ] || python3 -m venv "$VENV"
"$VENV/bin/python" -m pip install -q --upgrade pip
"$VENV/bin/python" -m pip install -q bpy==5.0.1 pillow numpy imageio-ffmpeg fonttools
FF=$("$VENV/bin/python" -c "import imageio_ffmpeg; print(imageio_ffmpeg.get_ffmpeg_exe())")
ln -sf "$FF" "$VENV/bin/ffmpeg"
cp "$REPO/local-runtime/ffprobe-shim.py" "$VENV/bin/ffprobe"; chmod +x "$VENV/bin/ffprobe"
echo "ffmpeg: $FF"
echo "== X11/GL stub libs (only if bpy does not import bare) =="
if ! "$VENV/bin/python" -c "import bpy" 2>/dev/null; then
  python3 "$REPO/local-runtime/make_xstubs.py"
else
  echo "bpy imports without stubs (system libs present here)"
fi
echo "== fonts (Baloo2 + Inter instanced from google/fonts variable fonts) =="
if [ ! -f "$REPO/kit/Baloo2.ttf" ] || [ ! -f "$REPO/kit/Inter-Bold.ttf" ]; then
  rm -rf /tmp/google-fonts
  git clone -q --depth 1 --filter=blob:none --sparse https://github.com/google/fonts.git /tmp/google-fonts
  (cd /tmp/google-fonts && git sparse-checkout set ofl/baloo2 ofl/inter)
  cp "/tmp/google-fonts/ofl/baloo2/Baloo2[wght].ttf" "$REPO/kit/Baloo2.ttf"
  "$VENV/bin/fonttools" varLib.instancer "/tmp/google-fonts/ofl/inter/Inter[opsz,wght].ttf" wght=700 -o "$REPO/kit/Inter-Bold.ttf" >/dev/null 2>&1
  "$VENV/bin/fonttools" varLib.instancer "/tmp/google-fonts/ofl/inter/Inter[opsz,wght].ttf" wght=600 -o "$REPO/kit/Inter-SemiBold.ttf" >/dev/null 2>&1
  rm -rf /tmp/google-fonts
fi
ls -la "$REPO"/kit/*.ttf | awk '{print "font:", $NF, $5"B"}'
echo "== symlinks expected by the skills =="
ln -sfn "$REPO/kit" "$HOME/kit"
ln -sfn "$REPO" "$HOME/3dv-repo"
mkdir -p "$HOME/.claude"; ln -sfn "$REPO/.claude/skills" "$HOME/.claude/skills"
echo
echo "Runtime ready. Every shell that runs the kit needs:"
echo '  export PATH=$HOME/.venvs/3dv/bin:$PATH'
echo '  export LD_LIBRARY_PATH=$HOME/.venvs/3dv/xstubs'
echo '  export PY=$HOME/.venvs/3dv/bin/python'
"$VENV/bin/python" -c "import bpy; print('bpy OK', bpy.app.version_string)" 2>/dev/null || LD_LIBRARY_PATH="$VENV/xstubs" "$VENV/bin/python" -c "import bpy; print('bpy OK (with xstubs)', bpy.app.version_string)"
