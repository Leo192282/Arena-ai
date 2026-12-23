#!/usr/bin/env bash
set -euo pipefail
P=$(cd "$(dirname "$0")/.." && pwd)
D="$P/.tools/skia-raster"
mkdir -p "$D"
if [ ! -f "$D/libgl_stubs.so" ] || [ "$P/tools/skia_gl_stubs.c" -nt "$D/libgl_stubs.so" ]; then
  gcc -shared -fPIC -O2 -o "$D/libgl_stubs.so" "$P/tools/skia_gl_stubs.c"
fi
ln -sf libgl_stubs.so "$D/libEGL.so.1"
ln -sf libgl_stubs.so "$D/libGL.so.1"
