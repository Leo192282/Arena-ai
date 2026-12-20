"""Test GDX-Toolbox: parser PE, patcher, arsip APK/XAPK, profil cheat, CLI."""
import json
import os
import shutil
import struct
import sys
import tempfile
import unittest
import zipfile

ROOT = os.path.dirname(os.path.dirname(os.path.abspath(__file__)))
sys.path.insert(0, ROOT)

from gdxpkg import archive, patcher, pe  # noqa: E402
from gdxpkg.cli import main as cli_main  # noqa: E402
from gdxpkg.profiles import (  # noqa: E402
    ProfileError, apply_profile, load, skeleton, verify_profile,
)

MARKER = bytes.fromhex("8B450883E801894508")   # 9 byte: sub dword [ebp+8],1
GODSTR = b"GODMODE_OFF"                        # 11 char
DEXSTR = b"cheats_locked"                      # 13 char
REPL_AMMO = bytes.fromhex("8B450883C063894508")
REPL_DEX = b"cheats_open__"                    # 13 char


def make_exe():
    dos = bytearray(0x80)
    dos[0:2] = b"MZ"
    struct.pack_into("<I", dos, 0x3C, 0x80)
    coff = b"PE\x00\x00" + struct.pack("<HHIIIHH", 0x14C, 1, 0, 0, 0, 0xE0, 0x102)
    opt = bytearray(0xE0)
    struct.pack_into("<H", opt, 0, 0x10B)          # PE32
    struct.pack_into("<I", opt, 16, 0x1000)        # entry RVA
    struct.pack_into("<I", opt, 28, 0x400000)      # image base
    struct.pack_into("<I", opt, 32, 0x1000)        # section align
    struct.pack_into("<I", opt, 36, 0x200)         # file align
    struct.pack_into("<I", opt, 56, 0x2000)        # size of image
    struct.pack_into("<I", opt, 60, 0x200)         # size of headers
    struct.pack_into("<I", opt, 68, 3)             # subsystem console
    struct.pack_into("<I", opt, 108, 16)           # number of rva
    sec = bytearray(40)
    sec[0:5] = b".text"
    struct.pack_into("<I", sec, 8, 0x200)          # vsize
    struct.pack_into("<I", sec, 12, 0x1000)        # vaddr
    struct.pack_into("<I", sec, 16, 0x200)         # rawsize
    struct.pack_into("<I", sec, 20, 0x200)         # rawptr
    struct.pack_into("<I", sec, 36, 0x60000020)    # chars
    headers = (bytes(dos) + coff + bytes(opt) + bytes(sec)).ljust(0x200, b"\x00")
    body = bytearray(0x200)
    body[0:len(MARKER)] = MARKER                   # file offset 0x200
    struct.pack_into("<I", body, 0x40, 100)        # file offset 0x240
    body[0x80:0x80 + len(GODSTR)] = GODSTR         # file offset 0x280
    return headers + bytes(body)


def make_apk(path):
    dex = b"dex\n035\x00" + b"\x00" * 32 + DEXSTR + b"\x00" * 16 + GODSTR + b"\x00" * 8
    so = b"\x00" * 64 + MARKER + b"\x00" * 64
    with zipfile.ZipFile(path, "w") as z:
        z.writestr("AndroidManifest.xml", b"\x00\x00binary-xml-dummy")
        z.writestr("classes.dex", dex)
        z.writestr("lib/arm64-v8a/libnative.so", so)
        z.writestr("assets/hello.txt", b"hello\n")
        z.writestr("META-INF/MANIFEST.MF", b"Manifest-Version: 1.0\n")
    return path


def write_json(path, obj):
    with open(path, "w", encoding="utf-8") as f:
        json.dump(obj, f, indent=2)
    return path


class TestBase(unittest.TestCase):
    def setUp(self):
        self.tmp = tempfile.mkdtemp(prefix="gdx_test_")

    def tearDown(self):
        shutil.rmtree(self.tmp, ignore_errors=True)

    def p(self, *parts):
        return os.path.join(self.tmp, *parts)


class TestPE(TestBase):
    def test_parse_sample(self):
        info = pe.parse(make_exe())
        self.assertEqual(info["arch"], "PE32")
        self.assertEqual(info["image_base"], 0x400000)
        self.assertEqual(info["entry_va"], 0x401000)
        self.assertEqual(len(info["sections"]), 1)
        s = info["sections"][0]
        self.assertEqual(s["name"], ".text")
        self.assertEqual(s["rawptr"], 0x200)
        self.assertEqual(info["imports"], [])

    def test_rva_to_offset(self):
        info = pe.parse(make_exe())
        self.assertEqual(pe.rva_to_offset(info["sections"], 0x1050), 0x250)
        self.assertIsNone(pe.rva_to_offset(info["sections"], 0x99999))

    def test_unpack_exe(self):
        exe = self.p("game.exe")
        with open(exe, "wb") as f:
            f.write(make_exe())
        out = archive.unpack(exe, self.p("exe_out"))
        self.assertTrue(os.path.isfile(os.path.join(out, "sections", "text.bin")))
        self.assertTrue(os.path.isfile(os.path.join(out, "pe_info.json")))
        self.assertTrue(os.path.isfile(os.path.join(out, "imports.txt")))
        with open(os.path.join(out, "sections", "text.bin"), "rb") as f:
            blob = f.read()
        self.assertEqual(blob[0:len(MARKER)], MARKER)

    def test_reject_non_pe(self):
        with self.assertRaises(pe.PEError):
            pe.parse(b"NOTAPEFILE" * 10)


class TestPatcher(unittest.TestCase):
    def test_parse_pattern_variants(self):
        self.assertEqual(patcher.parse_pattern("8B 45 ?? 01"),
                         [0x8B, 0x45, None, 0x01])
        self.assertEqual(patcher.parse_pattern("8B45??01"),
                         [0x8B, 0x45, None, 0x01])
        with self.assertRaises(patcher.PatchError):
            patcher.parse_pattern("8B 4G")

    def test_apply_pattern_and_wildcard(self):
        data = b"\x00" * 10 + MARKER + b"\xff" * 10
        new, n = patcher.apply_pattern(
            data, "8B 45 08 83 E8 01 89 45 08", "8B 45 08 83 C0 63 89 45 08")
        self.assertEqual(n, 1)
        self.assertEqual(new[10:19], REPL_AMMO)
        new2, n2 = patcher.apply_pattern(
            data, "8B 45 ?? 83 E8 ?? 89 45 08", "8B 45 99 83 C0 63 89 45 99")
        self.assertEqual(n2, 1)
        self.assertEqual(new2[10:19], bytes.fromhex("8B459983C063894599"))

    def test_pattern_length_mismatch(self):
        with self.assertRaises(patcher.PatchError):
            patcher.apply_pattern(b"abc", "01 02", "01 02 03")

    def test_pattern_missing(self):
        new, n = patcher.apply_pattern(b"\x00" * 32, "DE AD BE EF", "DE AD BE EF")
        self.assertIsNone(new)

    def test_string_patch(self):
        data = b"xx" + GODSTR + b"yy" + GODSTR
        new, n = patcher.apply_string(data, "GODMODE_OFF", "GODMODE_ON_")
        self.assertEqual(n, 2)
        self.assertNotIn(GODSTR, new)
        self.assertIn(b"GODMODE_ON_", new)
        with self.assertRaises(patcher.PatchError):
            patcher.apply_string(data, "AB", "ABC")

    def test_value_roundtrip(self):
        data = bytearray(64)
        new = patcher.write_value(bytes(data), 8, 0xDEADBEEF, 4, "little")
        self.assertEqual(patcher.read_value(new, 8, 4), 0xDEADBEEF)
        with self.assertRaises(patcher.PatchError):
            patcher.write_value(bytes(data), 63, 1, 4)

    def test_resolve_offset_section(self):
        info = pe.parse(make_exe())
        self.assertEqual(patcher.resolve_offset(".text+0x40", info), 0x240)
        self.assertEqual(patcher.resolve_offset("0x240"), 0x240)
        with self.assertRaises(patcher.PatchError):
            patcher.resolve_offset(".nope+0x10", info)
        with self.assertRaises(patcher.PatchError):
            patcher.resolve_offset(".text+0x10", None)

    def test_extract_strings(self):
        exe = make_exe()
        found = dict((off, txt) for off, txt in
                     patcher.extract_strings(exe, min_len=6))
        self.assertIn(GODSTR.decode(), found.values())
        self.assertEqual([off for off, t in
                          patcher.extract_strings(exe, min_len=6)
                          if t == GODSTR.decode()], [0x280])


class TestArchive(TestBase):
    def test_detect_kind(self):
        exe = self.p("a.exe")
        with open(exe, "wb") as f:
            f.write(make_exe())
        self.assertEqual(archive.detect_kind(exe), "exe")
        self.assertEqual(archive.detect_kind(make_apk(self.p("a.apk"))), "apk")
        xapk = self.p("a.xapk")
        with zipfile.ZipFile(xapk, "w") as z:
            z.writestr("manifest.json", "{}")
            z.writestr("base.apk", open(self.p("a.apk"), "rb").read())
        self.assertEqual(archive.detect_kind(xapk), "xapk")
        plain = self.p("a.zip")
        with zipfile.ZipFile(plain, "w") as z:
            z.writestr("readme.txt", "hi")
        self.assertEqual(archive.detect_kind(plain), "zip")
        unk = self.p("a.bin")
        with open(unk, "wb") as f:
            f.write(b"\x13\x37random")
        self.assertEqual(archive.detect_kind(unk), "unknown")

    def test_unpack_pack_roundtrip(self):
        apk = make_apk(self.p("game.apk"))
        out = archive.unpack(apk, self.p("game_out"))
        self.assertTrue(os.path.isfile(os.path.join(out, "classes.dex")))
        self.assertTrue(os.path.isfile(os.path.join(out, ".gdx_info.json")))
        rebuilt = archive.pack(out, self.p("rebuilt.apk"))
        with zipfile.ZipFile(rebuilt) as z:
            names = z.namelist()
            self.assertIn("classes.dex", names)
            self.assertNotIn(".gdx_info.json", names)
            self.assertEqual(z.read("lib/arm64-v8a/libnative.so").count(MARKER), 1)

    def test_unpack_xapk_inner(self):
        apk = make_apk(self.p("inner.apk"))
        xapk = self.p("game.xapk")
        with zipfile.ZipFile(xapk, "w") as z:
            z.writestr("manifest.json", '{"package_name":"com.x"}')
            with open(apk, "rb") as f:
                z.writestr("base.apk", f.read())
        out = archive.unpack(xapk, self.p("xapk_out"))
        self.assertTrue(os.path.isfile(
            os.path.join(out, archive.INNER_DIR, "base.apk", "AndroidManifest.xml")))

    def test_zip_slip_blocked(self):
        evil = self.p("evil.zip")
        with zipfile.ZipFile(evil, "w") as z:
            z.writestr("../pwned.txt", "x")
        with self.assertRaises(archive.ArchiveError):
            archive.unpack(evil, self.p("evil_out"))


class TestProfileExe(TestBase):
    def _setup(self):
        exe = self.p("game.exe")
        with open(exe, "wb") as f:
            f.write(make_exe())
        prof_path = write_json(self.p("game.cheats.json"), {
            "name": "T", "target": "exe",
            "patches": [
                {"id": "ammo", "type": "pattern",
                 "find": "8B 45 08 83 E8 01 89 45 08",
                 "replace": "8B 45 08 83 C0 63 89 45 08"},
                {"id": "god", "type": "string",
                 "find": "GODMODE_OFF", "replace": "GODMODE_ON_"},
                {"id": "coins", "type": "value",
                 "offset": ".text+0x40", "width": 4, "value": 999},
                {"id": "off", "type": "string",
                 "find": "AAAA", "replace": "BBBB", "enabled": False},
            ],
        })
        return exe, load(prof_path)

    def test_apply_verify_idempotent(self):
        exe, prof = self._setup()
        # sebelum apply
        r0 = verify_profile(exe, prof)
        self.assertEqual([r["code"] for r in r0][:3],
                         ["NOT_APPLIED", "NOT_APPLIED", "NOT_APPLIED"])
        self.assertEqual(r0[3]["code"], "SKIPPED")

        res = apply_profile(exe, prof)
        self.assertEqual([r["code"] for r in res][:3],
                         ["APPLIED", "APPLIED", "APPLIED"])
        self.assertTrue(os.path.exists(exe + ".bak"))

        with open(exe, "rb") as f:
            data = f.read()
        self.assertIn(REPL_AMMO, data)
        self.assertIn(b"GODMODE_ON_", data)
        self.assertEqual(struct.unpack_from("<I", data, 0x240)[0], 999)

        r1 = verify_profile(exe, prof)
        self.assertEqual([r["code"] for r in r1][:3],
                         ["PATCHED", "PATCHED", "PATCHED"])

        res2 = apply_profile(exe, prof)
        self.assertEqual([r["code"] for r in res2][:3],
                         ["ALREADY", "ALREADY", "ALREADY"])

    def test_pattern_missing_reported(self):
        exe, prof = self._setup()
        prof["patches"][0]["find"] = "11 22 33 44 55 66 77 88 99"
        res = apply_profile(exe, prof)
        self.assertEqual(res[0]["code"], "PATTERN_NOT_FOUND")

    def test_entry_type_rejected_on_exe(self):
        exe, prof = self._setup()
        prof["patches"] = [{"id": "e", "type": "entry", "file": "x", "source": "y"}]
        res = apply_profile(exe, prof)
        self.assertEqual(res[0]["code"], "ERROR")


class TestProfileApk(TestBase):
    def _setup(self):
        apk = make_apk(self.p("game.apk"))
        os.makedirs(self.p("payloads"), exist_ok=True)
        with open(self.p("payloads", "cheats.txt"), "wb") as f:
            f.write(b"GODMODE=1\n")
        prof_path = write_json(self.p("game.cheats.json"), {
            "name": "T", "target": "apk",
            "patches": [
                {"id": "native", "type": "pattern",
                 "file": "lib/arm64-v8a/libnative.so",
                 "find": "8B 45 08 83 E8 01 89 45 08",
                 "replace": "8B 45 08 83 C0 63 89 45 08"},
                {"id": "dexstr", "type": "string",
                 "file": "classes.dex",
                 "find": "cheats_locked", "replace": "cheats_open__"},
                {"id": "payload", "type": "entry",
                 "file": "assets/cheats.txt", "source": "payloads/cheats.txt"},
                {"id": "ghost", "type": "pattern",
                 "file": "lib/nope.so", "find": "00 11", "replace": "22 33"},
                {"id": "disabled", "type": "string",
                 "file": "classes.dex", "find": "hello", "replace": "world",
                 "enabled": False},
            ],
        })
        return apk, load(prof_path)

    def test_apply_verify_pack(self):
        apk, prof = self._setup()
        res = apply_profile(apk, prof)
        codes = {r["id"]: r["code"] for r in res}
        self.assertEqual(codes["native"], "APPLIED")
        self.assertEqual(codes["dexstr"], "APPLIED")
        self.assertEqual(codes["payload"], "APPLIED")
        self.assertEqual(codes["ghost"], "MISSING_TARGET")
        self.assertEqual(codes["disabled"], "SKIPPED")
        self.assertTrue(os.path.exists(apk + ".bak"))

        ver = {r["id"]: r["code"] for r in verify_profile(apk, prof)}
        self.assertEqual(ver["native"], "PATCHED")
        self.assertEqual(ver["dexstr"], "PATCHED")
        self.assertEqual(ver["payload"], "PATCHED")
        self.assertEqual(ver["ghost"], "MISSING")

        out = archive.unpack(apk, self.p("modded_out"))
        with open(os.path.join(out, "lib", "arm64-v8a", "libnative.so"), "rb") as f:
            self.assertIn(REPL_AMMO, f.read())
        with open(os.path.join(out, "classes.dex"), "rb") as f:
            data = f.read()
        self.assertIn(REPL_DEX, data)
        self.assertNotIn(DEXSTR, data)
        with open(os.path.join(out, "assets", "cheats.txt"), "rb") as f:
            self.assertEqual(f.read(), b"GODMODE=1\n")

    def test_reapply_idempotent(self):
        apk, prof = self._setup()
        apply_profile(apk, prof)
        res = apply_profile(apk, prof)
        codes = {r["id"]: r["code"] for r in res}
        self.assertEqual(codes["native"], "ALREADY")
        self.assertEqual(codes["dexstr"], "ALREADY")
        self.assertEqual(codes["payload"], "ALREADY")

    def test_xapk_apply_rejected(self):
        xapk = self.p("game.xapk")
        with zipfile.ZipFile(xapk, "w") as z:
            z.writestr("manifest.json", "{}")
            z.writestr("base.apk", b"MZ-not-relevant")
        prof = load(write_json(self.p("x.json"), {"patches": []}))
        with self.assertRaises(ProfileError):
            apply_profile(xapk, prof)


class TestExamplesAndCLI(TestBase):
    def test_example_profiles_valid(self):
        for name, expect_target in (("example_pc.json", "exe"),
                                    ("example_android.json", "apk")):
            path = os.path.join(ROOT, "profiles", name)
            prof = load(path)
            self.assertEqual(prof["target"], expect_target)
            self.assertTrue(prof["patches"])
            for p in prof["patches"]:
                self.assertIn(p["type"], ("pattern", "string", "value", "entry"))
                if p["type"] == "pattern":
                    fp = patcher.parse_pattern(p["find"])
                    rp = patcher.parse_pattern(p["replace"])
                    self.assertEqual(len(fp), len(rp), name)
                if p["type"] == "string":
                    self.assertEqual(len(p["find"]), len(p["replace"]), name)

    def test_skeleton_roundtrip(self):
        for kind in ("exe", "apk"):
            obj = skeleton(kind, "X")
            path = write_json(self.p("s_%s.json" % kind), obj)
            prof = load(path)
            self.assertEqual(prof["name"], "X")

    def test_cli_inspect_strings_version(self):
        exe = self.p("game.exe")
        with open(exe, "wb") as f:
            f.write(make_exe())
        apk = make_apk(self.p("game.apk"))
        self.assertEqual(cli_main(["version"]), 0)
        self.assertEqual(cli_main(["inspect", exe]), 0)
        self.assertEqual(cli_main(["inspect", apk]), 0)
        self.assertEqual(cli_main(["strings", exe, "--min", "6", "--limit", "50"]), 0)
        self.assertEqual(cli_main(["strings", apk]), 0)

    def test_cli_full_flow(self):
        apk = make_apk(self.p("game.apk"))
        self.assertEqual(cli_main(["unpack", apk, "-o", self.p("out1")]), 0)
        self.assertEqual(cli_main(["pack", self.p("out1"),
                                   "-o", self.p("repack.apk")]), 0)
        self.assertEqual(cli_main(["profile-init", apk,
                                   "-o", self.p("init.json")]), 0)
        self.assertTrue(os.path.isfile(self.p("init.json")))
        # apply memakai profil contoh (semua disabled -> tidak ada perubahan)
        ex = os.path.join(ROOT, "profiles", "example_android.json")
        self.assertEqual(cli_main(["apply", apk, "--profile", ex]), 0)


if __name__ == "__main__":
    unittest.main()
