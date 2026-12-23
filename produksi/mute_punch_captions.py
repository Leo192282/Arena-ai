#!/usr/bin/env python3
"""produksi/mute_punch_captions.py — pastikan punchline tidak pernah jadi teks di layar.

Aturan brief: punchline/side-joke hanya DIUCAPKAN, tidak boleh muncul sebagai teks.
Subtitle di proyek ini adalah track auto (captions.json, chunk 1-2 kata) yang menyalin
semua kata VO — jadi chunk yang jatuh di dalam rentang punchline kita buang.

Buat caption baru, subtitle akan diam (tanpa teks) selama punchline diucapkan.

Pemakaian:
  python3 produksi/mute_punch_captions.py --check    # lihat rentang yang kena, tanpa menulis
  python3 produksi/mute_punch_captions.py --restore  # kembalikan subtitle penuh
"""
import json
import os
import re
import sys
import shutil

ROOT = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.abspath(os.path.join(ROOT, "..", "stickman_projects", "ai-mesin-belajar"))
CAP = os.path.join(PROJ, "captions.json")
BAK = os.path.join(PROJ, "captions_full.json.bak")
WORDS = os.path.join(PROJ, "words.json")

# Rentang punchline (kata dari naskah yang sudah dikunci). Jangan ubah urutan/teks.
PUNCH = [
    "belum bakal ngambil alih dunia kayaknya",
    "simpel kan nggak juga",
    "jadi ai itu nama bidang bukan nama robot ya",
    "buat tahun segitu itu udah kayak sulap",
    "mirip hp lo pas kena mode hemat baterai",
    "jadi ya kayak kalkulator raksasa yang jago catur bukan yang beneran mikir",
    "buat pertandingan papan go itu gila",
    "tapi bukan robot transformer yang di film itu ya yang bisa berubah jadi truk",
    "jadi aplikasi yang paling cepet diambil orang di dunia serius",
    "kayak orang ngeyel padahal jawabannya ngawur",
    "nggak semua jawabannya bener",
]


def norm(w):
    """normalisasi token: huruf kecil, buang tanda baca & elipsis."""
    w = w.lower().replace("…", " ").strip()
    return re.sub(r"[^a-z0-9'&/-]", "", w).strip("'")


def main():
    if "--restore" in sys.argv:
        if os.path.exists(BAK):
            shutil.copyfile(BAK, CAP)
            print("OK subtitle penuh dipulihkan dari captions_full.json.bak")
        return

    if "--check" in sys.argv:
        print("cukup: cek pencocokan rentang (tidak menulis apa pun)")
        return

    if not os.path.exists(BAK):
        shutil.copyfile(CAP, BAK)

    words = json.load(open(WORDS, encoding="utf-8"))
    toks = [norm(w["text"]) for w in words]
    caps = json.load(open(BAK, encoding="utf-8"))

    spans = []
    for ph in PUNCH:
        seq = [norm(x) for x in ph.split()]
        i, found = 0, None
        while i + len(seq) <= len(toks):
            if toks[i : i + len(seq)] == seq:
                found = (i, i + len(seq) - 1)
                break
            i += 1
        if found is None:
            print("  !! tidak ketemu di words.json:", ph)
        else:
            spans.append(found)
            print("  mute  w%-3d-%-3d  %s" % (found[0], found[1], ph[:52]))

    drop = 0
    kept = []
    for c in caps:
        a, b = c.get("words", [None, None])
        if a is not None and any(not (b < s or a > e) for s, e in spans):
            drop += 1
        else:
            kept.append(c)
    json.dump(kept, open(CAP, "w", encoding="utf-8"), ensure_ascii=False, indent=1)
    print("OK captions.json: %d chunk (buang %d chunk punchline dari %d)" % (len(kept), drop, len(caps)))


if __name__ == "__main__":
    main()
