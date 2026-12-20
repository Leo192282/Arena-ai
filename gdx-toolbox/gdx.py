#!/usr/bin/env python3
"""GDX-Toolbox — GAMEDEV-X v2.0: pembongkar APK/XAPK/EXE + pemasang patch cheat.

Jalankan:  python3 gdx.py --help
"""
import os
import sys

sys.path.insert(0, os.path.dirname(os.path.abspath(__file__)))

from gdxpkg.cli import main  # noqa: E402

if __name__ == "__main__":
    sys.exit(main())
