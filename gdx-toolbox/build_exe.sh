#!/usr/bin/env bash
# Build biner GDX-Toolbox (Linux/macOS) — padanan build_exe.bat untuk Windows.
set -euo pipefail
cd "$(dirname "$0")"

python3 -m pip install --upgrade --user pyinstaller
python3 -m PyInstaller --onefile --name GDX-Toolbox \
  --distpath dist --workpath build gdx.py

echo
echo "Selesai: dist/GDX-Toolbox"
