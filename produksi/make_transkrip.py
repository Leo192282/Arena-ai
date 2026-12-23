#!/usr/bin/env python3
"""produksi/make_transkrip.py — tulis transkrip final + catatan produksi (bahasa Indonesia).

Waktu per adegan dibaca dari timeline.json hasil render (bukan kolom tc di naskah.json
yang masih berisi estimasi sebelum VO final).
"""
import json
import os

ROOT = os.path.dirname(os.path.abspath(__file__))
PROJ = os.path.abspath(os.path.join(ROOT, "..", "stickman_projects", "ai-mesin-belajar"))


def jam(t):
    m = int(t // 60)
    return "%02d:%05.2f" % (m, t - m * 60)


tl = json.load(open(os.path.join(PROJ, "timeline.json"), encoding="utf-8"))
nb = json.load(open(os.path.join(ROOT, "naskah.json"), encoding="utf-8"))
tim = {s["id"]: s for s in tl["scenes"]}

L = []
A = L.append
A("# Transkrip final — \"AI: MESIN YANG BELAJAR BERPIKIR\"")
A("")
A("- Durasi track yang dipakai render: **%.2f s** (`stickman_projects/ai-mesin-belajar/%s`)"
  % (tl["duration"], tl["audio"]))
A("- Frame: **%dx%d @ %g fps**, %d frame, %d adegan."
  % (tl["width"], tl["height"], tl["fps"], tl["totalFrames"], len(tl["scenes"])))
A("- Batas waktu tiap adegan presisi (dari `sa.py build`).")
A("")
A("> Catatan jujur: waktu **per kata** di dalam sebuah adegan adalah estimasi proporsional")
A("> (selisih ±0,25 s) karena tidak ada tool ASR/whisper di lingkungan ini — yang terverifikasi")
A("> adalah durasi tiap klip, batas adegan, dan posisi transisi.")
A("")
for s in nb["scenes"]:
    k = s["id"]
    t = tim[k]
    tr = t.get("transition")
    tn = tr.get("type") if isinstance(tr, dict) else str(tr)
    A("## %s · %s · [%s – %s]" % (k, s["title"], jam(t["start"]), jam(t["end"])))
    A("")
    A("- Emosi: %s" % s.get("emosi", "-"))
    A("- Caption: %s" % s.get("caption", "-"))
    A("- Transisi masuk: %s" % tn)
    A("")
    A("> %s" % s["naskah"])
    A("")
A("## Punchline / side-joke yang hanya diucapkan, tidak pernah muncul sebagai teks di layar")
A("")
PUNCH = [
    ("s01", "Santai, dia belum bakal ngambil alih dunia... kayaknya."),
    ("s02", "Simpel, kan? Nggak juga."),
    ("s03", "Jadi AI itu nama bidang, bukan nama robot, ya."),
    ("s03", "Buat tahun segitu, itu udah kayak sulap."),
    ("s04", "Modalnya cuma nyocokin kata, kayak temen yang jawabnya 'iya' doang."),
    ("s04", "Mirip HP lo pas kena mode hemat baterai."),
    ("s05", "Jadi ya kayak kalkulator raksasa yang jago catur, bukan yang beneran mikir."),
    ("s06", "Buat pertandingan papan Go, itu gila."),
    ("s07", "Tapi bukan robot Transformer yang di film itu ya, yang bisa berubah jadi truk."),
    ("s07", "Jadi aplikasi yang paling cepet diambil orang di dunia. Serius."),
    ("s08", "Kayak orang ngeyel, padahal jawabannya ngawur."),
]
for i, (k, q) in enumerate(PUNCH, 1):
    A("%d. (%s) %s" % (i, k, q))
A("")
A("### Catatan subtitle (penting, jujur)")
A("")
A("- Tidak ada satu pun punchline yang dijadikan **teks desain** di scene (label/panel/kartu judul):")
A("  sudah dicek di `scenes/*.js` — string gag hanya nama properti (`truk`, `robo`, `calc`) dan")
A("  *timing key* `at('sulap')`, bukan teks yang digambar.")
A("- Video ini punya **track subtitle otomatis** (`captions.json`, 346 chunk) yang menyalin seluruh VO,")
A("  jadi kata-kata punchline memang ikut muncul sebagai subtitle biasa, bukan sebagai teks joke.")
A("- Kalau lo mau punchline benar-benar TIDAK ada di layar sama sekali, tinggal jalankan:")
A("")
A("  ```")
A("  python3 produksi/mute_punch_captions.py     # buang chunk subtitle di rentang punchline")
A("  # lalu render ulang: render.py <project> --res 1080p  (~19 menit) + sa.py encode (~6 menit)")
A("  ```")
A("")
A("Semua punchline di atas dibacakan sebagai side remark: tempo sedikit naik, nada lebih ringan,")
A("satu ketukan jeda sebelum kembali ke tempo penjelasan. Di layar gag-nya cuma visual")
A("(truk + tanda X, ikon baterai, kartu A/B, angka melayang).")
A("")
A("## Keputusan produksi di sesi ini")
A("")
A("- Semua klip narasi direkam ulang dengan **voice-03** (suara yang dipilih), lalu tempo dinaikkan")
A("  1,104x supaya durasi masuk rentang 255–275 s → **267,47 s** VO, 588 kata, ~133 wpm.")
A("- Scene work: **mengadaptasi** 9 file scene yang ada (bukan rewrite), plus semua gag baru.")
A("- Audio: **tanpa musik** sesuai permintaan — hanya 115 efek suara prosedural (`sfx.py`),")
A("  puncak SFX dinormalisasi −11,7 dB di bawah puncak VO supaya narasi tetap paling dominan.")
A("- Palette Leo dipakai verbatim: garis #141414, muka putih, rambut #23160e, hoodie #ff8f17,")
A("  sling bag #276ee4, sepatu putih.")
A("- Semua visual digenerate kode (canvas/3D Lite3D + PNG vektor), tanpa generator gambar/video AI.")
A("")
open(os.path.join(ROOT, "TRANKRIP.md"), "w", encoding="utf-8").write("\n".join(L))
print("transkrip ditulis →", os.path.join(ROOT, "TRANKRIP.md"))
