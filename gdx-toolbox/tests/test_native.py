#!/usr/bin/env python3
"""Test biner native GDX — jalankan: python3 tests/test_native.py [path-ke-gdx]."""
import json
import os
import shutil
import struct
import subprocess
import sys
import tempfile
import zipfile

HERE = os.path.dirname(os.path.abspath(__file__))
sys.path.insert(0, HERE)

from test_toolbox import (  # noqa: E402
    REPL_AMMO, REPL_DEX, make_apk, make_exe, write_json,
)

GDX = sys.argv[1] if len(sys.argv) > 1 else os.path.join(
    HERE, "..", "native", "gdx")

FAILS = []


def run(*args):
    p = subprocess.run([GDX] + list(args), capture_output=True, text=True)
    return p.returncode, p.stdout, p.stderr


def ok(cond, msg):
    if cond:
        print("  PASS: %s" % msg)
    else:
        FAILS.append(msg)
        print("  FAIL: %s" % msg)


def main():
    tmp = tempfile.mkdtemp(prefix="gdxnat_")
    try:
        _suite(tmp)
    finally:
        shutil.rmtree(tmp, ignore_errors=True)
    print()
    if FAILS:
        print("GAGAL: %d test" % len(FAILS))
        return 1
    print("OK: semua test native lulus")
    return 0


def _suite(tmp):
    def p(*a):
        return os.path.join(tmp, *a)

    print("[1] versi & help")
    rc, out, _ = run("version")
    ok(rc == 0 and "GDX-Toolbox v2.0.0" in out, "version")

    print("[2] inspect")
    exe = p("game.exe")
    with open(exe, "wb") as f:
        f.write(make_exe())
    apk = make_apk(p("game.apk"))
    rc, out, _ = run("inspect", exe)
    ok(rc == 0 and "PE32" in out and ".text" in out and "ImageBase 0x400000" in out,
       "inspect exe")
    rc, out, _ = run("inspect", apk)
    ok(rc == 0 and "Jenis : APK" in out and "classes.dex x1" in out
       and ".so x1" in out, "inspect apk")

    print("[3] strings")
    rc, out, _ = run("strings", exe, "--min", "6", "--limit", "50")
    ok(rc == 0 and "GODMODE_OFF" in out and "00000280" in out,
       "strings offset 0x280")

    print("[4] apply/verify EXE")
    prof = write_json(p("e.json"), {
        "name": "T", "target": "exe",
        "patches": [
            {"id": "ammo", "type": "pattern",
             "find": "8B 45 08 83 E8 01 89 45 08",
             "replace": "8B 45 08 83 C0 63 89 45 08"},
            {"id": "god", "type": "string",
             "find": "GODMODE_OFF", "replace": "GODMODE_ON_"},
            {"id": "coins", "type": "value",
             "offset": ".text+0x40", "width": 4, "value": 999},
            {"id": "off", "type": "string", "find": "AAAA", "replace": "BBBB",
             "enabled": False},
        ],
    })
    rc, out, _ = run("apply", exe, "--profile", prof)
    ok(rc == 0 and out.count("TERPASANG") >= 3 and "Backup file asli" in out,
       "apply exe (3 patch + backup)")
    rc, out, _ = run("verify", exe, "--profile", prof)
    ok(rc == 0 and out.count("TERPASANG") >= 3 and "DILEWATI" in out,
       "verify exe")
    rc, out, _ = run("apply", exe, "--profile", prof)
    ok(rc == 0 and "SUDAH ADA" in out, "apply exe idempoten")
    data = open(exe, "rb").read()
    ok(REPL_AMMO in data and b"GODMODE_ON_" in data and
       struct.unpack_from("<I", data, 0x240)[0] == 999,
       "isi exe benar-benar terpatch")
    ok(os.path.exists(exe + ".bak"), "backup exe dibuat")

    print("[5] apply/verify/pack APK")
    os.makedirs(p("payloads"), exist_ok=True)
    with open(p("payloads", "cheats.txt"), "wb") as f:
        f.write(b"GODMODE=1\n")
    prof2 = write_json(p("a.json"), {
        "name": "T", "target": "apk",
        "patches": [
            {"id": "native", "type": "pattern",
             "file": "lib/arm64-v8a/libnative.so",
             "find": "8B 45 08 83 E8 01 89 45 08",
             "replace": "8B 45 08 83 C0 63 89 45 08"},
            {"id": "dexstr", "type": "string", "file": "classes.dex",
             "find": "cheats_locked", "replace": "cheats_open__"},
            {"id": "payload", "type": "entry", "file": "assets/cheats.txt",
             "source": "payloads/cheats.txt"},
            {"id": "ghost", "type": "pattern", "file": "lib/nope.so",
             "find": "00 11", "replace": "22 33"},
        ],
    })
    rc, out, _ = run("apply", apk, "--profile", prof2)
    ok(rc == 1 and out.count("TERPASANG") >= 3
       and "TARGET TIDAK ADA" in out, "apply apk (ghost missing -> rc=1)")
    rc, out, _ = run("verify", apk, "--profile", prof2)
    ok(rc == 1 and out.count("TERPASANG") >= 3 and "TIDAK ADA" in out,
       "verify apk")
    z = zipfile.ZipFile(apk)
    ok(REPL_AMMO in z.read("lib/arm64-v8a/libnative.so"), "so terpatch")
    dex = z.read("classes.dex")
    ok(REPL_DEX in dex and b"cheats_locked" not in dex, "dex terpatch")
    ok(z.read("assets/cheats.txt") == b"GODMODE=1\n", "entry payload masuk")
    z.close()
    rc, out, _ = run("unpack", apk, "-o", p("out1"))
    ok(rc == 0 and os.path.isfile(p("out1", "classes.dex")), "unpack apk")
    rc, out, _ = run("pack", p("out1"), "-o", p("re.apk"))
    ok(rc == 0, "pack")
    z = zipfile.ZipFile(p("re.apk"))
    names = z.namelist()
    ok(".gdx_info.json" not in names and "classes.dex" in names,
       "pack exclude .gdx_info.json")
    z.close()

    print("[6] xapk")
    xapk = p("g.xapk")
    with zipfile.ZipFile(xapk, "w") as z:
        z.writestr("manifest.json", "{}")
        with open(apk, "rb") as f:
            z.writestr("base.apk", f.read())
    rc, out, _ = run("inspect", xapk)
    ok(rc == 0 and "XAPK" in out and "base.apk" in out, "inspect xapk")
    rc, _, _ = run("unpack", xapk, "-o", p("xk"))
    ok(rc == 0 and os.path.isfile(
        p("xk", "__apks__", "base.apk", "AndroidManifest.xml")),
       "unpack xapk + apk di dalam")

    print("[7] proteksi zip-slip")
    evil = p("evil.zip")
    with zipfile.ZipFile(evil, "w") as z:
        z.writestr("../pwned.txt", "x")
    rc, _, err = run("unpack", evil, "-o", p("evil_out"))
    ok(rc != 0 and not os.path.exists(p("pwned.txt"))
       and "zip-slip" in (err + out if False else err),
       "entry ../ ditolak")

    print("[8] profile-init")
    rc, out, _ = run("profile-init", apk, "-o", p("init.json"),
                     "--name", "GameX")
    ok(rc == 0 and os.path.isfile(p("init.json")), "profile-init membuat file")
    with open(p("init.json"), encoding="utf-8") as f:
        skel = json.load(f)
    ok(skel["name"] == "GameX" and skel["target"] == "apk"
       and len(skel["patches"]) >= 3, "struktur profil valid")

    print("[9] apply --out (tidak mengubah file asli)")
    before = open(apk, "rb").read()
    prof3 = write_json(p("b.json"), {
        "patches": [{"id": "x", "type": "string", "file": "classes.dex",
                     "find": "GODMODE_OFF", "replace": "GODMODE_ON_"}],
    })
    rc, out, _ = run("apply", apk, "--profile", prof3, "--out", p("mod.apk"))
    ok(rc == 0 and open(apk, "rb").read() == before
       and os.path.isfile(p("mod.apk"))
       and b"GODMODE_ON_" in zipfile.ZipFile(p("mod.apk")).read("classes.dex"),
       "--out menulis file terpisah")


if __name__ == "__main__":
    sys.exit(main())
