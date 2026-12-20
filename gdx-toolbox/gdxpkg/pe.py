"""Parser file PE (EXE/DLL) murni tanpa dependensi eksternal.

Mengurai header DOS/COFF/optional, section, import, export, dan overlay,
lalu menyediakan fungsi konversi RVA -> offset file.
"""
import struct

class PEError(ValueError):
    """Dipakai baca file bukan PE / PE rusak."""


MACHINE_NAMES = {
    0x014C: "x86 (32-bit)",
    0x8664: "x64 (64-bit)",
    0x01C0: "ARM",
    0x01C4: "ARM Thumb-2",
    0xAA64: "ARM64",
}

SUBSYSTEM_NAMES = {
    1: "Native",
    2: "Windows GUI",
    3: "Windows Console",
    5: "OS/2",
    7: "POSIX",
    9: "Windows CE",
    10: "EFI Application",
}


def _u16(b, o):
    return struct.unpack_from("<H", b, o)[0]


def _u32(b, o):
    return struct.unpack_from("<I", b, o)[0]


def _u64(b, o):
    return struct.unpack_from("<Q", b, o)[0]


def _cstr(data, off, limit=260):
    if off is None or off < 0 or off >= len(data):
        return None
    end = data.find(b"\x00", off, off + limit)
    if end < 0:
        end = min(off + limit, len(data))
    return data[off:end].decode("latin-1", "replace")


def rva_to_offset(sections, rva):
    """Konversi RVA ke offset file berdasarkan tabel section."""
    if rva is None:
        return None
    for s in sections:
        span = max(s["vsize"], s["rawsize"])
        if s["vaddr"] <= rva < s["vaddr"] + span:
            delta = rva - s["vaddr"]
            if delta >= s["rawsize"]:
                return None  # RVA di bagian yang tidak punya data file
            return s["rawptr"] + delta
    return None


def parse(data):
    """Urai bytes PE -> dict info (sections, imports, exports, dll, ...)."""
    if len(data) < 0x40 or data[:2] != b"MZ":
        raise PEError("bukan file PE (header MZ tidak ada)")
    e_lfanew = _u32(data, 0x3C)
    if e_lfanew + 24 > len(data) or data[e_lfanew:e_lfanew + 4] != b"PE\x00\x00":
        raise PEError("signature PE tidak valid")

    coff = e_lfanew + 4
    machine = _u16(data, coff)
    nsec = _u16(data, coff + 2)
    timestamp = _u32(data, coff + 4)
    size_opt = _u16(data, coff + 16)
    characteristics = _u16(data, coff + 18)

    opt = coff + 20
    if opt + 112 > len(data):
        raise PEError("optional header terpotong")
    magic = _u16(data, opt)
    if magic == 0x10B:
        arch = "PE32"
    elif magic == 0x20B:
        arch = "PE32+"
    else:
        raise PEError("optional header magic tak dikenal: 0x%04x" % magic)

    entry_rva = _u32(data, opt + 16)
    if arch == "PE32+":
        image_base = _u64(data, opt + 24)
    else:
        image_base = _u32(data, opt + 28)
    section_align = _u32(data, opt + 32)
    file_align = _u32(data, opt + 36)
    size_of_image = _u32(data, opt + 56)
    size_of_headers = _u32(data, opt + 60)
    checksum = _u32(data, opt + 64)
    subsystem = _u16(data, opt + 68)
    dll_chars = _u16(data, opt + 70)
    nrva = _u32(data, opt + 108)

    dirs = []
    dirs_off = opt + 112
    for i in range(min(max(nrva, 0), 16)):
        o = dirs_off + 8 * i
        if o + 8 > len(data):
            break
        dirs.append({"rva": _u32(data, o), "size": _u32(data, o + 4)})
    while len(dirs) < 16:
        dirs.append({"rva": 0, "size": 0})

    sec_off = opt + size_opt
    sections = []
    for i in range(nsec):
        o = sec_off + 40 * i
        if o + 40 > len(data):
            break
        raw_name = data[o:o + 8].split(b"\x00")[0]
        sections.append({
            "name": raw_name.decode("latin-1", "replace"),
            "vsize": _u32(data, o + 8),
            "vaddr": _u32(data, o + 12),
            "rawsize": _u32(data, o + 16),
            "rawptr": _u32(data, o + 20),
            "chars": _u32(data, o + 36),
        })

    # Overlay: data setelah section terakhir.
    end = size_of_headers
    for s in sections:
        end = max(end, s["rawptr"] + s["rawsize"])
    overlay = data[end:] if end < len(data) else b""

    info = {
        "arch": arch,
        "machine": MACHINE_NAMES.get(machine, "0x%04x" % machine),
        "machine_code": machine,
        "timestamp": timestamp,
        "characteristics": characteristics,
        "entry_rva": entry_rva,
        "entry_va": image_base + entry_rva,
        "image_base": image_base,
        "section_align": section_align,
        "file_align": file_align,
        "size_of_image": size_of_image,
        "size_of_headers": size_of_headers,
        "checksum": checksum,
        "subsystem": SUBSYSTEM_NAMES.get(subsystem, str(subsystem)),
        "dll_characteristics": dll_chars,
        "sections": sections,
        "data_dirs": dirs,
        "overlay_size": len(overlay),
        "_data": data,  # tidak ikut diserialisasi
    }
    info["imports"] = _parse_imports(data, dirs, sections, arch == "PE32+")
    info["exports"] = _parse_exports(data, dirs, sections)
    return info


def _parse_imports(data, dirs, sections, is64):
    if dirs[1]["rva"] == 0:
        return []
    off = rva_to_offset(sections, dirs[1]["rva"])
    if off is None:
        return []
    dlls = []
    step = 8 if is64 else 4
    for _ in range(4096):  # pengaman loop
        if off + 20 > len(data):
            break
        oft, _tds, _fc, name_rva, ft = struct.unpack_from("<5I", data, off)
        if oft == 0 and name_rva == 0 and ft == 0:
            break
        name_off = rva_to_offset(sections, name_rva)
        dll_name = _cstr(data, name_off) or "?"
        funcs = []
        thunk_rva = oft or ft
        to = rva_to_offset(sections, thunk_rva)
        if to is not None:
            for _j in range(8192):
                if to + step > len(data):
                    break
                if is64:
                    val = _u64(data, to)
                else:
                    val = _u32(data, to)
                if val == 0:
                    break
                if val & (0x8000000000000000 if is64 else 0x80000000):
                    funcs.append("#%d" % (val & 0xFFFF))
                else:
                    no = rva_to_offset(sections, val & 0x7FFFFFFF)
                    fname = _cstr(data, no + 2) if no is not None else None
                    funcs.append(fname or "?")
                to += step
        dlls.append({"dll": dll_name, "funcs": funcs})
        off += 20
    return dlls


def _parse_exports(data, dirs, sections):
    if dirs[0]["rva"] == 0:
        return {"name": None, "count": 0, "funcs": []}
    off = rva_to_offset(sections, dirs[0]["rva"])
    if off is None or off + 40 > len(data):
        return {"name": None, "count": 0, "funcs": []}
    (_chr, _ts, _maj, _min, name_rva, _base, nfunc, nnames,
     _addr_rva, names_rva, ords_rva) = struct.unpack_from("<IIHHIIIIIII", data, off)
    dll_off = rva_to_offset(sections, name_rva)
    dll_name = _cstr(data, dll_off)
    funcs = []
    names_off = rva_to_offset(sections, names_rva)
    ords_off = rva_to_offset(sections, ords_rva)
    if names_off is not None and ords_off is not None:
        for i in range(min(nnames, 4096)):
            if names_off + 4 * i + 4 > len(data):
                break
            nrva = _u32(data, names_off + 4 * i)
            no = rva_to_offset(sections, nrva)
            fname = _cstr(data, no)
            if fname:
                funcs.append(fname)
    return {"name": dll_name, "count": nfunc, "funcs": funcs}


def info_json_safe(info):
    """Salinan info PE tanpa field biner besar (aman ditulis ke JSON)."""
    out = {k: v for k, v in info.items() if not k.startswith("_")}
    return out
