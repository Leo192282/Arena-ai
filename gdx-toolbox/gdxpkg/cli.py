"""Antarmuka baris perintah GDX-Toolbox."""
import argparse
import json
import os
import sys
import zipfile

from . import __version__, archive, patcher, pe
from .archive import ArchiveError
from .patcher import PatchError
from .pe import PEError
from .profiles import ProfileError, apply_profile, candidates, load, skeleton, verify_profile

LABELS = {
    "APPLIED": "TERPASANG",
    "ALREADY": "SUDAH ADA",
    "SKIPPED": "DILEWATI",
    "MISSING_TARGET": "TARGET TIDAK ADA",
    "PATTERN_NOT_FOUND": "POLA TIDAK DITEMUKAN",
    "ERROR": "GAGAL",
    "PATCHED": "TERPASANG",
    "NOT_APPLIED": "BELUM",
    "MISSING": "TIDAK ADA",
}
OK_CODES = {"APPLIED", "ALREADY", "SKIPPED", "PATCHED"}


def _human(n):
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return ("%d B" % n) if unit == "B" else ("%.1f %s" % (n, unit))
        n /= 1024.0
    return str(n)


def _print_results(results, title):
    print(title)
    for r in results:
        label = LABELS.get(r["code"], r["code"])
        print("  [%-18s] %-24s %s" % (label, r["id"], r["detail"]))
    bad = [r for r in results if r["code"] not in OK_CODES]
    print("  -> %d ok, %d bermasalah" % (len(results) - len(bad), len(bad)))
    return 1 if bad else 0


# ------------------------------------------------------------------ commands

def cmd_unpack(a):
    out = archive.unpack(a.file, a.output)
    kind = archive.detect_kind(a.file) if os.path.splitext(a.file)[1] else "?"
    # deteksi ulang setelah selesai (kind asli dibaca ulang untuk akurasi)
    try:
        kind = archive.detect_kind(a.file)
    except ArchiveError:
        pass
    print("[OK] Bongkar %s -> %s/ (jenis: %s)" % (os.path.basename(a.file), out, kind))
    if kind == "xapk":
        print("     APK di dalam sudah dibongkar ke %s/__apks__/" % out)
    if kind == "exe":
        print("     Section: sections/, import: imports.txt, info: pe_info.json")
    return 0


def cmd_pack(a):
    out = archive.pack(a.dir, a.output)
    print("[OK] Pasang %s/ -> %s (%s)" % (a.dir, out, _human(os.path.getsize(out))))
    if out.lower().endswith((".apk", ".xapk")):
        print("     Catatan: file hasil pack BELUM ditandatangani. Lihat README "
              "untuk langkah zipalign + apksigner.")
    return 0


def cmd_inspect(a):
    info = archive.inspect(a.file)
    size = info["size"]
    print("File  : %s (%s)" % (info["path"], _human(size)))

    if info["kind"] == "exe":
        pei = info["pe"]
        print("Jenis : EXE (%s, %s)" % (pei["arch"], pei["machine"]))
        print("Entry : RVA 0x%x  VA 0x%x  ImageBase 0x%x"
              % (pei["entry_rva"], pei["entry_va"], pei["image_base"]))
        print("Subsystem: %s   Checksum: 0x%x" % (pei["subsystem"], pei["checksum"]))
        print("Sections (%d):" % len(pei["sections"]))
        print("  %-10s %-12s %-12s %-12s %-12s" %
              ("Nama", "VA", "Raw ptr", "Raw size", "VSize"))
        for s in pei["sections"]:
            print("  %-10s 0x%010x 0x%010x 0x%010x 0x%010x"
                  % (s["name"], s["vaddr"], s["rawptr"], s["rawsize"], s["vsize"]))
        imps = pei["imports"]
        print("Imports: %d DLL" % len(imps))
        for d in imps[:8]:
            print("  %s (%d fungsi): %s%s"
                  % (d["dll"], len(d["funcs"]),
                     ", ".join(d["funcs"][:6]),
                     ", ..." if len(d["funcs"]) > 6 else ""))
        if len(imps) > 8:
            print("  ... +%d DLL lagi" % (len(imps) - 8))
        ex = pei["exports"]
        print("Exports: %d fungsi%s" % (ex["count"],
                                        " (%s)" % ex["name"] if ex["name"] else ""))
        print("Overlay: %s" % _human(pei["overlay_size"]))
        return 0

    kind_names = {"apk": "APK", "xapk": "XAPK (berisi APK)", "zip": "ZIP"}
    print("Jenis : %s" % kind_names.get(info["kind"], info["kind"].upper()))
    print("Entries: %d  (deflated %d / stored %d)"
          % (info["count"], info["deflated"], info["stored"]))
    print("Ukuran : %s -> %s" % (_human(info["size"]), _human(info["usize"])))
    det = []
    if info["has_manifest"]:
        det.append("AndroidManifest.xml")
    if info["has_dex"]:
        det.append("classes.dex x%d" % info["dex_count"])
    if info["so_count"]:
        det.append(".so x%d" % info["so_count"])
    if info["obb"]:
        det.append("OBB: " + ", ".join(info["obb"]))
    det.append("signature %s" % ("ADA" if info["signed"] else "TIDAK ADA"))
    print("Deteksi: " + " | ".join(det))
    if info["inner_apk"]:
        print("APK dalam: " + ", ".join(info["inner_apk"]))
    print("Struktur top-level:")
    for name, cnt in info["top"][:12]:
        print("  %-28s %d entries" % (name, cnt))
    return 0


def cmd_strings(a):
    encs = {"ascii": ("ascii",), "utf16": ("utf-16le",), "both": ("ascii", "utf-16le")}
    enc = encs[a.enc]
    path = a.file
    if zipfile.is_zipfile(path):
        entry = a.entry
        with zipfile.ZipFile(path) as z:
            names = z.namelist()
            if entry is None:
                entry = "classes.dex" if "classes.dex" in names else None
            if entry is None:
                print("[ERROR] file zip — tentukan entry, contoh: "
                      "--entry lib/arm64-v8a/libnative.so")
                return 1
            if entry not in names:
                print("[ERROR] entry tidak ada: %s" % entry)
                return 1
            data = z.read(entry)
        src = "%s!%s" % (path, entry)
    else:
        with open(path, "rb") as f:
            data = f.read()
        src = path
    found = patcher.extract_strings(data, min_len=a.min, encodings=enc, limit=a.limit)
    print("Strings dari %s (min %d char, %d hasil%s):"
          % (src, a.min, len(found), ", terbatas" if len(found) >= a.limit else ""))
    for off, txt in found:
        print("  %08x  %s" % (off, txt))
    return 0


def cmd_profile_init(a):
    kind = archive.detect_kind(a.file)
    if kind == "xapk":
        print("[ERROR] XAPK: bongkar dulu (unpack), lalu profile-init pada apk di dalamnya")
        return 1
    skel_kind = "exe" if kind == "exe" else "apk"
    skel = skeleton(skel_kind, a.name or os.path.basename(a.file))
    try:
        skel["candidates"] = candidates(kind, a.file)
    except Exception:
        skel["candidates"] = []
    out = a.output or (os.path.splitext(os.path.basename(a.file))[0] + ".cheats.json")
    with open(out, "w", encoding="utf-8") as f:
        json.dump(skel, f, indent=2, ensure_ascii=False)
    print("[OK] Kerangka profil dibuat: %s" % out)
    print("     Edit patch (enabled=true, find/replace sesuai game), lalu: "
          "python3 gdx.py apply %s --profile %s" % (a.file, out))
    return 0


def cmd_apply(a):
    prof = load(a.profile)
    results = apply_profile(a.file, prof, out=a.output, backup=not a.no_backup)
    rc = _print_results(results, "Terapkan cheat ke %s (profil: %s):"
                        % (a.file, os.path.basename(a.profile)))
    bak = a.file + ".bak"
    if os.path.exists(bak) and not a.output:
        print("Backup file asli: %s" % bak)
    if rc == 0:
        print("[OK] Selesai.")
    return rc


def cmd_verify(a):
    prof = load(a.profile)
    results = verify_profile(a.file, prof)
    return _print_results(results, "Verifikasi %s (profil: %s):"
                          % (a.file, os.path.basename(a.profile)))


def cmd_version(_a):
    print("GDX-Toolbox v%s (GAMEDEV-X v2.0)" % __version__)
    return 0


# ------------------------------------------------------------------ parser

def build_parser():
    epilog = """contoh:
  python3 gdx.py unpack game.apk
  python3 gdx.py unpack game.xapk
  python3 gdx.py unpack game.exe
  python3 gdx.py inspect game.exe
  python3 gdx.py strings game.apk --entry classes.dex
  python3 gdx.py profile-init game.exe -o game.cheats.json
  python3 gdx.py apply game.exe --profile game.cheats.json
  python3 gdx.py apply game.apk --profile game.cheats.json
  python3 gdx.py verify game.apk --profile game.cheats.json
  python3 gdx.py pack game_unpacked -o game_modded.apk
"""
    p = argparse.ArgumentParser(
        prog="gdx",
        description="GDX-Toolbox — bongkar APK/XAPK/EXE & pasang patch cheat (profil JSON).",
        epilog=epilog,
        formatter_class=argparse.RawDescriptionHelpFormatter,
    )
    sub = p.add_subparsers(dest="cmd", required=True)

    sp = sub.add_parser("unpack", help="bongkar APK/XAPK/zip/EXE ke folder")
    sp.add_argument("file")
    sp.add_argument("-o", "--output", help="folder tujuan (default: <nama>_unpacked)")
    sp.set_defaults(fn=cmd_unpack)

    sp = sub.add_parser("pack", help="pasang ulang folder hasil unpack jadi file")
    sp.add_argument("dir")
    sp.add_argument("-o", "--output", help="file tujuan (.apk/.xapk/.zip)")
    sp.set_defaults(fn=cmd_pack)

    sp = sub.add_parser("inspect", help="lihat struktur file (APK/XAPK/EXE)")
    sp.add_argument("file")
    sp.set_defaults(fn=cmd_inspect)

    sp = sub.add_parser("strings", help="ekstrak string printable (cari kandidat cheat)")
    sp.add_argument("file")
    sp.add_argument("--entry", help="entry di dalam zip (default: classes.dex)")
    sp.add_argument("--min", type=int, default=4, help="panjang minimum (default 4)")
    sp.add_argument("--enc", choices=("ascii", "utf16", "both"), default="both")
    sp.add_argument("--limit", type=int, default=2000, help="maks baris hasil")
    sp.set_defaults(fn=cmd_strings)

    sp = sub.add_parser("profile-init", help="buat kerangka profil cheat dari file game")
    sp.add_argument("file")
    sp.add_argument("-o", "--output", help="file profil keluaran (JSON)")
    sp.add_argument("--name", help="nama game untuk profil")
    sp.set_defaults(fn=cmd_profile_init)

    sp = sub.add_parser("apply", help="terapkan profil cheat ke APK/EXE")
    sp.add_argument("file")
    sp.add_argument("--profile", required=True, help="file profil JSON")
    sp.add_argument("--out", dest="output", help="tulis hasil ke file lain (tanpa ubah asli)")
    sp.add_argument("--no-backup", action="store_true", help="jangan buat .bak")
    sp.set_defaults(fn=cmd_apply)

    sp = sub.add_parser("verify", help="cek status patch tanpa mengubah file")
    sp.add_argument("file")
    sp.add_argument("--profile", required=True, help="file profil JSON")
    sp.set_defaults(fn=cmd_verify)

    sp = sub.add_parser("version", help="tampilkan versi")
    sp.set_defaults(fn=cmd_version)
    return p


def main(argv=None):
    parser = build_parser()
    args = parser.parse_args(argv)
    try:
        return args.fn(args)
    except (ArchiveError, ProfileError, PatchError, PEError, FileNotFoundError,
            zipfile.BadZipFile, PermissionError, IsADirectoryError) as e:
        print("[ERROR] %s" % e, file=sys.stderr)
        return 1


if __name__ == "__main__":
    sys.exit(main())
