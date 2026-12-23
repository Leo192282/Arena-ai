#!/usr/bin/env python3
"""pkg-config minimal untuk OpenH264 lokal yang dikompilasi dari sumber resmi Cisco."""
import os
import sys
from pathlib import Path

prefix = Path(os.environ.get('OPENH264_PREFIX', Path(__file__).resolve().parents[1] / '.tools' / 'openh264'))
args = sys.argv[1:]
if args == ['--version']:
    print('1.0.0')
    sys.exit(0)
if any('openh264' in a for a in args):
    if '--exists' in args:
        sys.exit(0 if (prefix / 'lib/libopenh264.a').exists() else 1)
    if '--modversion' in args or '--version' in args:
        print('2.7.0')
    elif '--variable=includedir' in args or any(a.startswith('--variable=includedir') for a in args):
        print(prefix / 'include')
    elif '--cflags' in args:
        print(f'-I{prefix / "include"}')
    elif '--libs' in args:
        print(f'-L{prefix / "lib"} -lopenh264 -lstdc++ -lpthread -lm')
    else:
        sys.exit(0)
else:
    sys.exit(1)
