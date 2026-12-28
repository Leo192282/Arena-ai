#!/usr/bin/env bash
# Build Chrome.exe (Windows x64 launcher) from Linux/macOS/WSL.
# Picks the first available compiler: zig cc, python -m ziglang, or MinGW gcc.
set -euo pipefail
cd "$(dirname "$0")/src"
mkdir -p ../dist
OUT="../dist/Chrome.exe"
FLAGS="-O2 -s -Wl,--subsystem,windows"

if command -v zig >/dev/null 2>&1; then
  zig cc -target x86_64-windows-gnu $FLAGS -o "$OUT" launcher.c app.rc -lshell32
elif command -v x86_64-w64-mingw32-gcc >/dev/null 2>&1; then
  x86_64-w64-mingw32-gcc -mwindows $FLAGS -o "$OUT" launcher.c app.rc -lshell32
elif python3 -m ziglang version >/dev/null 2>&1; then
  python3 -m ziglang cc -target x86_64-windows-gnu $FLAGS -o "$OUT" launcher.c app.rc -lshell32
else
  echo "Tidak ada compiler ditemukan. Install salah satu:"
  echo "  pip install ziglang   (lalu: python3 -m ziglang cc ...)"
  echo "  apt install mingw-w64"
  exit 1
fi
echo "OK -> $OUT"
ls -lh "$OUT"
