"""Engine patch cheat: pola byte (wildcard), string, nilai numerik, resolusi offset."""
import re


class PatchError(ValueError):
    """Kesalahan pada definisi patch."""


_WS = re.compile(r"\s+")


def parse_pattern(s):
    """Parse string pola hex -> list[int|None]. None = wildcard.

    Format didukung:
      "8B 45 08 83 E8 01"   (token dipisah spasi)
      "8B450883E801"        (hex rapat)
      "8B 45 ?? 01"         (? / ?? = wildcard)
    """
    if not isinstance(s, str) or not s.strip():
        raise PatchError("pola kosong")
    s = s.strip()
    if _WS.search(s):
        toks = s.split()
    else:
        toks = []
        i = 0
        while i < len(s):
            if s[i] == "?":
                j = i
                while j < len(s) and s[j] == "?":
                    j += 1
                toks.append(s[i:j])
                i = j
            else:
                if i + 1 >= len(s):
                    raise PatchError("panjang pola hex ganjil di posisi %d: %r" % (i, s))
                toks.append(s[i:i + 2])
                i += 2
    out = []
    for t in toks:
        tl = t.lower()
        if tl and set(tl) == {"?"}:
            out.append(None)
        else:
            if len(t) != 2 or any(c not in "0123456789abcdefABCDEF" for c in t):
                raise PatchError("token pola tidak valid: %r" % t)
            out.append(int(t, 16))
    if not out:
        raise PatchError("pola kosong")
    return out


def _regex(pats):
    body = b"".join(b"." if p is None else bytes((p,)) for p in pats)
    return re.compile(body, re.DOTALL)


def find_all(data, pats):
    """Offset semua kemunculan pola (list[int])."""
    return [m.start() for m in _regex(pats).finditer(data)]


def apply_pattern(data, find_s, replace_s, occurrence=0):
    """Terapkan patch pola. Mengembalikan (bytes_baru|None, jumlah).

    None berarti pola find tidak ditemukan.
    occurrence: indeks 0-based, atau "all" untuk semua kemunculan.
    Byte '?' pada replace mempertahankan byte asli.
    """
    fp = parse_pattern(find_s)
    rp = parse_pattern(replace_s)
    if len(fp) != len(rp):
        raise PatchError(
            "panjang find (%d token) harus sama dengan replace (%d token)"
            % (len(fp), len(rp))
        )
    matches = find_all(data, fp)
    if not matches:
        return None, 0
    if occurrence == "all":
        idxs = matches
    else:
        try:
            occ = int(occurrence)
        except (TypeError, ValueError):
            raise PatchError("occurrence harus angka atau 'all'")
        if occ < 0 or occ >= len(matches):
            return None, 0
        idxs = [matches[occ]]
    new = bytearray(data)
    for m in idxs:
        orig = data[m:m + len(rp)]
        for i, p in enumerate(rp):
            if p is not None:
                new[m + i] = p
    return bytes(new), len(idxs)


def encode_string(s, encoding="ascii"):
    enc = (encoding or "ascii").lower()
    if enc in ("ascii", "utf-8", "utf8"):
        return s.encode("utf-8")
    if enc in ("utf-16le", "utf16", "utf16le"):
        return s.encode("utf-16-le")
    raise PatchError("encoding string tidak dikenal: %r (pakai ascii/utf-16le)" % encoding)


def apply_string(data, find_s, replace_s, encoding="ascii"):
    """Ganti string (in-place, panjang wajib sama). (bytes_baru|None, jumlah)."""
    f = encode_string(find_s, encoding)
    r = encode_string(replace_s, encoding)
    if len(f) != len(r):
        raise PatchError(
            "panjang string harus sama untuk patch in-place (%d != %d char)"
            % (len(find_s), len(replace_s))
        )
    if not f:
        raise PatchError("string find kosong")
    if f not in data:
        return None, 0
    return data.replace(f, r), data.count(f)


def write_value(data, offset, value, width=4, endian="little"):
    """Tulis integer ke offset file. Mengembalikan bytes baru."""
    import struct
    if width not in (1, 2, 4, 8):
        raise PatchError("width harus 1/2/4/8")
    if offset < 0 or offset + width > len(data):
        raise PatchError(
            "offset 0x%x (+%d) di luar ukuran file (0x%x)"
            % (offset, width, len(data))
        )
    fmt = ("<" if endian == "little" else ">") + {1: "B", 2: "H", 4: "I", 8: "Q"}[width]
    if value < 0:
        raise PatchError("nilai negatif tidak didukung")
    maxv = (1 << (8 * width)) - 1
    if value > maxv:
        raise PatchError("nilai %d melebihi maksimum width %d (%d)" % (value, width, maxv))
    new = bytearray(data)
    struct.pack_into(fmt, new, offset, value)
    return bytes(new)


def read_value(data, offset, width=4, endian="little"):
    import struct
    if width not in (1, 2, 4, 8):
        raise PatchError("width harus 1/2/4/8")
    if offset < 0 or offset + width > len(data):
        raise PatchError("offset 0x%x di luar ukuran file" % offset)
    fmt = ("<" if endian == "little" else ">") + {1: "B", 2: "H", 4: "I", 8: "Q"}[width]
    return struct.unpack_from(fmt, data, offset)[0]


_SEC_OFF_RE = re.compile(r"^(?P<sec>.+?)\+(?P<off>0[xX][0-9a-fA-F]+|\d+)$")


def resolve_offset(spec, pe_info=None):
    """Resolusi spesifikasi offset -> offset file.

    Didukung:
      1234 / "1234" / "0x400"        -> offset file absolut
      ".text+0x123"                  -> offset di dalam section (butuh info PE)
    """
    if isinstance(spec, int):
        return int(spec)
    s = str(spec).strip()
    if not s:
        raise PatchError("offset kosong")
    m = _SEC_OFF_RE.match(s)
    if m:
        sec_name = m.group("sec")
        inner = int(m.group("off"), 0)
        if pe_info is None:
            raise PatchError(
                "offset section (%s) hanya bisa dipakai target EXE" % sec_name
            )
        for sec in pe_info["sections"]:
            if sec["name"] == sec_name:
                if inner >= max(sec["rawsize"], sec["vsize"]):
                    raise PatchError(
                        "offset +%s melebihi ukuran section %s" % (m.group("off"), sec_name)
                    )
                return sec["rawptr"] + inner
        raise PatchError("section %r tidak ditemukan di PE" % sec_name)
    try:
        return int(s, 0)
    except ValueError:
        raise PatchError("offset tidak valid: %r" % s)


def parse_int(v, field="value"):
    if isinstance(v, int):
        return v
    try:
        return int(str(v).strip(), 0)
    except ValueError:
        raise PatchError("%s tidak valid: %r" % (field, v))


_ASCII_RE_FMT = r"[\x20-\x7e]{%d,}"
_UTF16_RE_FMT = r"(?:[\x20-\x7e]\x00){%d,}"


def extract_strings(data, min_len=4, encodings=("ascii",), limit=5000):
    """Ekstrak string printable -> list[(offset, teks)] terurut offset."""
    out = []
    seen = set()
    for enc in encodings:
        if enc == "ascii":
            pat = re.compile(rb"[\x20-\x7e]{%d,}" % min_len)
            decode = lambda b: b.decode("ascii")  # noqa: E731
        elif enc in ("utf-16le", "utf16"):
            pat = re.compile(rb"(?:[\x20-\x7e]\x00){%d,}" % min_len)
            decode = lambda b: b.decode("utf-16-le")  # noqa: E731
        else:
            continue
        for m in pat.finditer(data):
            if m.start() in seen:
                continue
            seen.add(m.start())
            txt = decode(m.group())
            if txt:
                out.append((m.start(), txt))
    out.sort()
    return out[:limit]
