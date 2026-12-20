"""Profil cheat: load, apply, dan verify patch terhadap APK/EXE."""
import json
import os
import shutil
import struct
import tempfile
import zipfile

from . import archive, patcher, pe

PATCH_TYPES = ("pattern", "string", "value", "entry")


class ProfileError(ValueError):
    """Profil/patch tidak valid."""


def load(path):
    with open(path, encoding="utf-8") as f:
        try:
            prof = json.load(f)
        except ValueError as e:
            raise ProfileError("profil JSON tidak valid: %s" % e)
    if not isinstance(prof, dict) or not isinstance(prof.get("patches"), list):
        raise ProfileError("profil harus objek JSON dengan field 'patches' (list)")
    prof["_dir"] = os.path.dirname(os.path.abspath(path))
    prof["_path"] = os.path.abspath(path)
    return prof


def _enabled(p):
    return bool(p.get("enabled", True))


def _pid(p, idx):
    return str(p.get("id") or "patch_%d" % idx)


# ---------------------------------------------------------------- internals

def _do_pattern(data, p):
    find_s = p.get("find")
    repl_s = p.get("replace")
    if not find_s or repl_s is None:
        raise ProfileError("patch pattern butuh 'find' dan 'replace'")
    new, n = patcher.apply_pattern(data, find_s, repl_s, p.get("occurrence", 0))
    if new is None:
        rp = patcher.parse_pattern(repl_s)
        if patcher.find_all(data, rp):
            return data, "ALREADY", "pola replace sudah ada"
        return data, "PATTERN_NOT_FOUND", "pola find tidak ditemukan di file"
    if new == data:
        return data, "ALREADY", "tidak ada byte berubah"
    return new, "APPLIED", "%d occurrence dipatch" % n


def _do_string(data, p):
    find_s = p.get("find")
    repl_s = p.get("replace")
    if not find_s or repl_s is None:
        raise ProfileError("patch string butuh 'find' dan 'replace'")
    enc = p.get("encoding", "ascii")
    new, n = patcher.apply_string(data, find_s, repl_s, enc)
    if new is None:
        r = patcher.encode_string(repl_s, enc)
        if r in data:
            return data, "ALREADY", "string replace sudah ada"
        return data, "PATTERN_NOT_FOUND", "string find tidak ditemukan di file"
    if new == data:
        return data, "ALREADY", "tidak ada perubahan"
    return new, "APPLIED", "%d kemunculan diganti" % n


def _do_value(data, p, pe_info=None):
    if p.get("offset") is None or p.get("value") is None:
        raise ProfileError("patch value butuh 'offset' dan 'value'")
    off = patcher.resolve_offset(p["offset"], pe_info)
    width = int(p.get("width", 4))
    value = patcher.parse_int(p["value"])
    endian = p.get("endian", "little")
    cur = patcher.read_value(data, off, width, endian)
    if cur == value:
        return data, "ALREADY", "nilai sudah sesuai @0x%x" % off
    new = patcher.write_value(data, off, value, width, endian)
    return new, "APPLIED", "0x%x: %d -> %d (width %d)" % (off, cur, value, width)


def _needs_pe(p):
    if p.get("type") != "value":
        return False
    spec = str(p.get("offset", ""))
    return "+" in spec and not spec.startswith("0x") and not spec.startswith("0X")


def _write_target(target, data, out, backup):
    if out:
        with open(out, "wb") as f:
            f.write(data)
        return
    if backup:
        bak = target + ".bak"
        if not os.path.exists(bak):
            shutil.copy2(target, bak)
    d = os.path.dirname(os.path.abspath(target))
    fd, tmp = tempfile.mkstemp(prefix=".gdx_tmp_", dir=d)
    try:
        with os.fdopen(fd, "wb") as f:
            f.write(data)
        os.replace(tmp, target)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


def _write_zip(target, infos, contents, pending, out, backup):
    target_write = out or target
    if not out and backup:
        bak = target + ".bak"
        if not os.path.exists(bak):
            shutil.copy2(target, bak)
    d = os.path.dirname(os.path.abspath(target_write))
    fd, tmp = tempfile.mkstemp(prefix=".gdx_tmp_", suffix=".zip", dir=d)
    os.close(fd)
    try:
        with zipfile.ZipFile(tmp, "w") as zout:
            for i in infos:
                data = pending.pop(i.filename, None)
                if data is None:
                    data = contents[i.filename]
                zout.writestr(i, data)
            for name, data in pending.items():  # entry baru
                zi = zipfile.ZipInfo(name)
                zi.compress_type = zipfile.ZIP_DEFLATED
                zi.external_attr = 0o644 << 16
                zout.writestr(zi, data)
        os.replace(tmp, target_write)
    finally:
        if os.path.exists(tmp):
            os.remove(tmp)


# ---------------------------------------------------------------- apply

def apply_profile(target, prof, out=None, backup=True):
    """Terapkan seluruh patch aktif profil ke target. -> list hasil."""
    kind = archive.detect_kind(target)
    if kind == "xapk":
        raise ProfileError(
            "target XAPK: jalankan 'unpack' dulu, patch file *.apk di dalamnya, "
            "lalu 'pack' folder hasilnya menjadi .xapk"
        )
    if kind == "exe":
        return _apply_exe(target, prof, out, backup)
    if kind in ("apk", "zip"):
        return _apply_zip(target, prof, out, backup)
    raise ProfileError("target tidak didukung: %s" % kind)


def _apply_exe(target, prof, out, backup):
    with open(target, "rb") as f:
        data = f.read()
    pe_info = None

    def get_pe():
        nonlocal pe_info
        if pe_info is None:
            pe_info = pe.parse(data)
        return pe_info

    results = []
    changed = False
    for idx, p in enumerate(prof["patches"]):
        if not isinstance(p, dict):
            results.append({"id": "patch_%d" % idx, "code": "ERROR",
                            "detail": "patch bukan objek"})
            continue
        pid = _pid(p, idx)
        if not _enabled(p):
            results.append({"id": pid, "code": "SKIPPED", "detail": "enabled=false"})
            continue
        t = p.get("type")
        try:
            if t not in PATCH_TYPES:
                raise ProfileError("tipe tidak dikenal: %r" % t)
            if t == "entry":
                raise ProfileError("tipe 'entry' hanya untuk target APK/ZIP")
            if t == "pattern":
                new, code, detail = _do_pattern(data, p)
            elif t == "string":
                new, code, detail = _do_string(data, p)
            else:
                new, code, detail = _do_value(data, p, get_pe() if _needs_pe(p) else None)
            if new is not None:
                if new != data:
                    changed = True
                data = new
        except (patcher.PatchError, ProfileError, pe.PEError, KeyError) as e:
            new, code, detail = data, "ERROR", str(e)
        results.append({"id": pid, "code": code, "detail": detail})

    if changed:
        _write_target(target, data, out, backup)
    return results


def _apply_zip(target, prof, out, backup):
    with zipfile.ZipFile(target) as z:
        infos = z.infolist()
        contents = {i.filename: z.read(i) for i in infos}

    pending = {}   # nama entry -> bytes baru
    results = []
    changed = False

    for idx, p in enumerate(prof["patches"]):
        if not isinstance(p, dict):
            results.append({"id": "patch_%d" % idx, "code": "ERROR",
                            "detail": "patch bukan objek"})
            continue
        pid = _pid(p, idx)
        if not _enabled(p):
            results.append({"id": pid, "code": "SKIPPED", "detail": "enabled=false"})
            continue
        t = p.get("type")
        name = p.get("file")
        try:
            if t not in PATCH_TYPES:
                raise ProfileError("tipe tidak dikenal: %r" % t)
            if t == "entry":
                if not name:
                    raise ProfileError("patch entry butuh 'file' (path di dalam apk)")
                src = p.get("source")
                if not src:
                    raise ProfileError("patch entry butuh 'source' (file payload)")
                src_path = src if os.path.isabs(src) else os.path.join(prof["_dir"], src)
                if not os.path.isfile(src_path):
                    raise ProfileError("payload tidak ditemukan: %s" % src_path)
                with open(src_path, "rb") as f:
                    new = f.read()
                cur = pending.get(name, contents.get(name))
                if cur is not None and cur == new:
                    code, detail = "ALREADY", "isi entry sudah sesuai payload"
                elif name in contents:
                    code, detail = "APPLIED", "entry diganti dari %s" % os.path.basename(src_path)
                else:
                    code, detail = "APPLIED", "entry baru ditambahkan"
                pending[name] = new
            else:
                if not name:
                    raise ProfileError("patch %r butuh 'file' (path di dalam apk)" % t)
                if name not in contents:
                    results.append({"id": pid, "code": "MISSING_TARGET",
                                    "detail": "entry tidak ada: %s" % name})
                    continue
                data = pending.get(name, contents[name])
                if t == "pattern":
                    new, code, detail = _do_pattern(data, p)
                elif t == "string":
                    new, code, detail = _do_string(data, p)
                else:
                    new, code, detail = _do_value(data, p, None)
                if new is not None:
                    if new != data:
                        pending[name] = new
                        code = "APPLIED" if code == "APPLIED" else code
                    else:
                        # tidak berubah; pastikan state tetap
                        pass
        except (patcher.PatchError, ProfileError, KeyError) as e:
            code, detail = "ERROR", str(e)
        results.append({"id": pid, "code": code, "detail": detail})

    # hitung apakah benar-benar ada perubahan nyata
    real = {k: v for k, v in pending.items()
            if contents.get(k) != v}
    if real:
        changed = True
    if changed:
        _write_zip(target, infos, contents, pending, out, backup)
    return results


# ---------------------------------------------------------------- verify

def verify_profile(target, prof):
    """Cek status tiap patch: PATCHED / NOT_APPLIED / MISSING / SKIPPED / ERROR."""
    kind = archive.detect_kind(target)
    if kind == "xapk":
        raise ProfileError("target XAPK: verify dilakukan pada file apk di dalamnya")
    if kind == "exe":
        with open(target, "rb") as f:
            files = {None: f.read()}
        pe_info = None
        try:
            pe_info = pe.parse(files[None])
        except pe.PEError:
            pe_info = None
    elif kind in ("apk", "zip"):
        with zipfile.ZipFile(target) as z:
            files = {i.filename: z.read(i) for i in z.infolist()}
        pe_info = None
    else:
        raise ProfileError("target tidak didukung: %s" % kind)

    results = []
    for idx, p in enumerate(prof["patches"]):
        if not isinstance(p, dict):
            results.append({"id": "patch_%d" % idx, "code": "ERROR",
                            "detail": "patch bukan objek"})
            continue
        pid = _pid(p, idx)
        if not _enabled(p):
            results.append({"id": pid, "code": "SKIPPED", "detail": "enabled=false"})
            continue
        t = p.get("type")
        name = p.get("file")
        try:
            if t not in PATCH_TYPES:
                raise ProfileError("tipe tidak dikenal: %r" % t)
            key = None if kind == "exe" else name
            if kind != "exe" and name not in files:
                results.append({"id": pid, "code": "MISSING",
                                "detail": "entry tidak ada: %s" % name})
                continue
            data = files[key]

            if t == "entry":
                if not name:
                    raise ProfileError("patch entry butuh 'file'")
                src = p.get("source") or ""
                src_path = src if os.path.isabs(src) else os.path.join(prof["_dir"], src)
                if name not in files:
                    code, detail = "MISSING", "entry tidak ada: %s" % name
                elif not os.path.isfile(src_path):
                    code, detail = "ERROR", "payload tidak ditemukan: %s" % src_path
                else:
                    with open(src_path, "rb") as f:
                        same = f.read() == files[name]
                    code = "PATCHED" if same else "NOT_APPLIED"
                    detail = "isi entry cocok payload" if same else "isi entry berbeda dari payload"
            elif t == "pattern":
                fp = patcher.parse_pattern(p.get("find") or "")
                rp = patcher.parse_pattern(p.get("replace") or "")
                if patcher.find_all(data, rp):
                    code, detail = "PATCHED", "pola replace ada"
                elif patcher.find_all(data, fp):
                    code, detail = "NOT_APPLIED", "pola find masih asli"
                else:
                    code, detail = "MISSING", "pola tidak ditemukan sama sekali"
            elif t == "string":
                enc = p.get("encoding", "ascii")
                f_b = patcher.encode_string(p.get("find") or "", enc)
                r_b = patcher.encode_string(p.get("replace") or "", enc)
                if r_b in data:
                    code, detail = "PATCHED", "string replace ada"
                elif f_b in data:
                    code, detail = "NOT_APPLIED", "string find masih asli"
                else:
                    code, detail = "MISSING", "string tidak ditemukan sama sekali"
            elif t == "value":
                off = patcher.resolve_offset(p.get("offset"),
                                             pe_info if kind == "exe" else None)
                width = int(p.get("width", 4))
                value = patcher.parse_int(p.get("value"))
                cur = patcher.read_value(data, off, width, p.get("endian", "little"))
                if cur == value:
                    code, detail = "PATCHED", "nilai sesuai @0x%x" % off
                else:
                    code, detail = "NOT_APPLIED", "nilai @0x%x = %d (target %d)" % (off, cur, value)
            else:
                raise ProfileError("tipe tidak dikenal: %r" % t)
        except (patcher.PatchError, ProfileError, pe.PEError, KeyError) as e:
            code, detail = "ERROR", str(e)
        results.append({"id": pid, "code": code, "detail": detail})
    return results


# ---------------------------------------------------------------- init

def skeleton(kind, name="Game Baru"):
    """Kerangka profil siap-edit sesuai jenis target."""
    if kind == "exe":
        return {
            "name": name,
            "target": "exe",
            "instructions": (
                "Isi 'patches' dengan patch aktif (enabled=true). "
                "Offset EXE: absolut ('0x401000') atau section ('.text+0x123'). "
                "Cari kandidat string: python3 gdx.py strings <exe>"
            ),
            "patches": [
                {
                    "id": "contoh_pola_amunisi",
                    "type": "pattern",
                    "enabled": False,
                    "description": "Contoh: sub amunisi -> add amunisi (ganti dengan pola asli)",
                    "find": "8B 45 08 83 E8 01 89 45 08",
                    "replace": "8B 45 08 83 C0 63 89 45 08",
                    "occurrence": 0,
                },
                {
                    "id": "contoh_string",
                    "type": "string",
                    "enabled": False,
                    "description": "Contoh: ubah status string (panjang sama)",
                    "find": "GODMODE_OFF",
                    "replace": "GODMODE_ON_",
                    "encoding": "ascii",
                },
                {
                    "id": "contoh_nilai",
                    "type": "value",
                    "enabled": False,
                    "description": "Contoh: timpa 4 byte (uint32) di section .data",
                    "offset": ".data+0x10",
                    "width": 4,
                    "value": "0x000F4240",
                    "endian": "little",
                },
            ],
        }
    return {
        "name": name,
        "target": "apk",
        "instructions": (
            "Isi 'patches' dengan patch aktif. Field 'file' = path di dalam apk "
            "(mis. lib/arm64-v8a/libnative.so / classes.dex). Tipe 'entry' menambah/"
            "mengganti file di dalam apk (source relatif terhadap file profil ini)."
        ),
        "patches": [
            {
                "id": "contoh_pola_native",
                "type": "pattern",
                "enabled": False,
                "description": "Contoh: mov r0,#0; bx lr -> mov r0,#1; bx lr (ganti pola asli)",
                "file": "lib/arm64-v8a/libnative.so",
                "find": "00 A0 E3 1E FF 2F E1",
                "replace": "01 A0 E3 1E FF 2F E1",
                "occurrence": 0,
            },
            {
                "id": "contoh_string_dex",
                "type": "string",
                "enabled": False,
                "description": "Contoh: buka kunci cheat string (panjang sama)",
                "file": "classes.dex",
                "find": "cheats_locked",
                "replace": "cheats_open__",
                "encoding": "ascii",
            },
            {
                "id": "contoh_tambah_file",
                "type": "entry",
                "enabled": False,
                "description": "Contoh: sisipkan file payload ke assets/",
                "file": "assets/cheats.txt",
                "source": "payloads/cheats.txt",
            },
        ],
    }


def candidates(kind, path, limit=20):
    """Kandidat string untuk membantu menulis profil (hasil perintah profile-init)."""
    from . import patcher as _p
    data = None
    if kind == "exe":
        with open(path, "rb") as f:
            data = f.read()
    elif kind in ("apk", "zip"):
        with zipfile.ZipFile(path) as z:
            for entry in ("classes.dex", "assets/data.bin"):
                if entry in z.namelist():
                    data = z.read(entry)
                    break
    if not data:
        return []
    out = []
    for off, txt in _p.extract_strings(data, min_len=6, limit=limit * 3):
        if any(ch.isdigit() for ch in txt) or txt.isupper() or "_" in txt:
            out.append({"offset": "0x%x" % off, "text": txt})
        if len(out) >= limit:
            break
    return out
