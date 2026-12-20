"""Bongkar/pasang arsip: APK, XAPK, zip generik, dan dump section EXE."""
import json
import os
import re
import shutil
import struct
import zipfile

from . import pe

INFO_NAME = ".gdx_info.json"
INNER_DIR = "__apks__"  # hasil ekstrak apk di dalam xapk (tidak ikut di-pack)


class ArchiveError(ValueError):
    """Kesalahan arsip/paket."""


def is_zip(path):
    return zipfile.is_zipfile(path)


def detect_kind(path):
    """Deteksi jenis file: apk | xapk | zip | exe | unknown."""
    if not os.path.isfile(path):
        raise ArchiveError("file tidak ditemukan: %s" % path)
    if zipfile.is_zipfile(path):
        with zipfile.ZipFile(path) as z:
            names = z.namelist()
        if any(n.lower().endswith(".apk") for n in names):
            return "xapk"
        if "AndroidManifest.xml" in names or "classes.dex" in names:
            return "apk"
        return "zip"
    with open(path, "rb") as f:
        magic = f.read(2)
    if magic == b"MZ":
        return "exe"
    return "unknown"


def _safe_join(root, name):
    """Cegah zip-slip: pastikan target tetap di dalam root."""
    dest = os.path.realpath(os.path.join(root, name))
    root_abs = os.path.realpath(root)
    if dest != root_abs and not dest.startswith(root_abs + os.sep):
        raise ArchiveError("entry berbahaya (zip-slip) ditolak: %r" % name)
    return dest


def _entry_meta(z):
    meta = {}
    for i in z.infolist():
        meta[i.filename] = {
            "size": i.file_size,
            "compress": i.compress_type,
            "crc": i.CRC,
        }
    return meta


def unpack(path, outdir=None):
    """Bongkar APK/XAPK/zip ke folder. Mengembalikan path folder hasil."""
    kind = detect_kind(path)
    if kind == "exe":
        return unpack_exe(path, outdir)
    if kind == "unknown":
        raise ArchiveError("file bukan zip/APK/XAPK/EXE yang dikenali: %s" % path)

    if outdir is None:
        outdir = os.path.splitext(os.path.basename(path))[0] + "_unpacked"
    if os.path.exists(outdir) and os.listdir(outdir):
        raise ArchiveError("folder tujuan sudah ada & tidak kosong: %s" % outdir)
    os.makedirs(outdir, exist_ok=True)

    with zipfile.ZipFile(path) as z:
        meta = _entry_meta(z)
        for i in z.infolist():
            dest = _safe_join(outdir, i.filename)
            if i.is_dir() or i.filename.endswith("/"):
                os.makedirs(dest, exist_ok=True)
                continue
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with z.open(i) as src, open(dest, "wb") as out:
                shutil.copyfileobj(src, out)

    info = {
        "source": os.path.basename(path),
        "kind": kind,
        "entries": meta,
    }
    with open(os.path.join(outdir, INFO_NAME), "w", encoding="utf-8") as f:
        json.dump(info, f, indent=2)

    # XAPK: bongkar juga tiap apk di dalamnya.
    if kind == "xapk":
        for name in sorted(meta):
            if name.lower().endswith(".apk") and os.path.isfile(os.path.join(outdir, name)):
                inner_out = os.path.join(outdir, INNER_DIR, name)
                _unpack_zip_file(os.path.join(outdir, name), inner_out)
    return outdir


def _unpack_zip_file(zip_path, outdir):
    os.makedirs(outdir, exist_ok=True)
    with zipfile.ZipFile(zip_path) as z:
        for i in z.infolist():
            dest = _safe_join(outdir, i.filename)
            if i.filename.endswith("/"):
                os.makedirs(dest, exist_ok=True)
                continue
            os.makedirs(os.path.dirname(dest), exist_ok=True)
            with z.open(i) as src, open(dest, "wb") as out:
                shutil.copyfileobj(src, out)


def unpack_exe(path, outdir=None):
    """Bongkar EXE: section biner, import/export, overlay, info JSON."""
    if outdir is None:
        outdir = os.path.splitext(os.path.basename(path))[0] + "_unpacked"
    os.makedirs(outdir, exist_ok=True)
    with open(path, "rb") as f:
        data = f.read()
    info = pe.parse(data)

    sec_dir = os.path.join(outdir, "sections")
    os.makedirs(sec_dir, exist_ok=True)
    used = set()
    for s in info["sections"]:
        safe = re.sub(r"[^A-Za-z0-9._-]", "_", s["name"]).lstrip(".") or "unnamed"
        base, k = safe, 1
        while safe in used:
            k += 1
            safe = "%s_%d" % (base, k)
        used.add(safe)
        blob = data[s["rawptr"]:s["rawptr"] + s["rawsize"]]
        with open(os.path.join(sec_dir, safe + ".bin"), "wb") as out:
            out.write(blob)

    if info["overlay_size"]:
        start = len(data) - info["overlay_size"]
        with open(os.path.join(outdir, "overlay.bin"), "wb") as out:
            out.write(data[start:])

    with open(os.path.join(outdir, "pe_info.json"), "w", encoding="utf-8") as f:
        json.dump(pe.info_json_safe(info), f, indent=2)

    with open(os.path.join(outdir, "imports.txt"), "w", encoding="utf-8") as f:
        for dll in info["imports"]:
            f.write("%s: %s\n" % (dll["dll"], ", ".join(dll["funcs"])))

    with open(os.path.join(outdir, "exports.txt"), "w", encoding="utf-8") as f:
        ex = info["exports"]
        if ex["name"]:
            f.write("DLL: %s (%d fungsi)\n" % (ex["name"], ex["count"]))
        for name in ex["funcs"]:
            f.write("%s\n" % name)
    return outdir


def pack(dirpath, outpath=None):
    """Pasang ulang folder hasil unpack menjadi file zip/apk/xapk.

    Otomatis mengecualikan: .gdx_info.json, __apks__/, dan file *.bak.
    Jenis kompresi per-entry dipertahankan dari info unpack bila ada.
    """
    if not os.path.isdir(dirpath):
        raise ArchiveError("folder tidak ditemukan: %s" % dirpath)
    if outpath is None:
        outpath = os.path.basename(os.path.normpath(dirpath)) + ".apk"

    cmap = {}
    info_path = os.path.join(dirpath, INFO_NAME)
    if os.path.isfile(info_path):
        with open(info_path, encoding="utf-8") as f:
            try:
                info = json.load(f)
                cmap = {k: v.get("compress") for k, v in info.get("entries", {}).items()}
            except (ValueError, AttributeError):
                cmap = {}

    def excluded(rel):
        if rel == INFO_NAME:
            return True
        if rel.startswith(INNER_DIR + "/"):
            return True
        if rel.endswith(".bak"):
            return True
        return False

    entries = []
    for root, dirs, files in os.walk(dirpath):
        dirs[:] = [d for d in dirs if os.path.relpath(os.path.join(root, d), dirpath)
                   .replace(os.sep, "/") != INNER_DIR]
        for fn in files:
            full = os.path.join(root, fn)
            rel = os.path.relpath(full, dirpath).replace(os.sep, "/")
            if excluded(rel):
                continue
            entries.append((rel, full))
    entries.sort()

    tmp = outpath + ".tmp~"
    try:
        with zipfile.ZipFile(tmp, "w") as z:
            for rel, full in entries:
                ct = cmap.get(rel)
                if ct is None:
                    ct = zipfile.ZIP_DEFLATED
                zi = zipfile.ZipInfo(rel)
                zi.compress_type = ct
                zi.external_attr = 0o644 << 16
                with open(full, "rb") as f:
                    z.writestr(zi, f.read())
        os.replace(tmp, outpath)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)
    return outpath


def _human(n):
    for unit in ("B", "KB", "MB", "GB"):
        if n < 1024 or unit == "GB":
            return "%.1f %s" % (n, unit) if unit != "B" else "%d B" % n
        n /= 1024.0
    return str(n)


def inspect(path):
    """Ringkasan struktur file -> dict (untuk ditampilkan CLI)."""
    kind = detect_kind(path)
    if kind == "exe":
        with open(path, "rb") as f:
            data = f.read()
        info = pe.parse(data)
        return {"kind": kind, "path": path, "size": len(data), "pe": pe.info_json_safe(info)}

    if kind == "unknown":
        raise ArchiveError("file tidak dikenali (bukan zip/APK/XAPK/EXE)")

    out = {"kind": kind, "path": path, "size": os.path.getsize(path)}
    with zipfile.ZipFile(path) as z:
        infos = z.infolist()
    names = [i.filename for i in infos]
    out["count"] = len(infos)
    out["stored"] = sum(1 for i in infos if i.compress_type == zipfile.ZIP_STORED)
    out["deflated"] = sum(1 for i in infos if i.compress_type == zipfile.ZIP_DEFLATED)
    out["usize"] = sum(i.file_size for i in infos)
    out["csize"] = sum(i.compress_size for i in infos)
    out["has_manifest"] = "AndroidManifest.xml" in names
    out["has_dex"] = any(n == "classes.dex" or re.match(r"classes\d*\.dex$", n) for n in names)
    out["dex_count"] = sum(1 for n in names if re.match(r"classes\d*\.dex$", n))
    out["so_count"] = sum(1 for n in names if n.endswith(".so"))
    out["obb"] = [n for n in names if n.endswith(".obb")]
    out["signed"] = any(n.startswith("META-INF/") and (n.endswith(".SF") or n.endswith(".RSA")
                                                      or n.endswith(".DSA") or n.endswith(".EC"))
                        for n in names)
    out["inner_apk"] = [n for n in names if n.lower().endswith(".apk")]
    tops = {}
    for n in names:
        top = n.split("/")[0] if "/" in n else "(root)"
        tops[top] = tops.get(top, 0) + 1
    out["top"] = sorted(tops.items(), key=lambda kv: -kv[1])
    return out
