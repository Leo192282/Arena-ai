#!/usr/bin/env python3
"""Kunci naskah "AI: MESIN YANG BELAJAR BERPIKIR" — 9 adegan (versi brief final, 255-275s).
naskah  = bentuk final (kata & angka sejarah TIDAK diubah)  -> transkrip & arsip
tts     = bentuk baca untuk TTS: naskah + fonetik nama asing (tidak menambah/mengurangi kata)
Menulis: produksi/naskah.txt, produksi/naskah.json, produksi/tts/sXX.txt + statistik.
"""
from __future__ import annotations

import json
import re
from pathlib import Path

ROOT = Path(__file__).resolve().parent
OUT = ROOT
(OUT / "tts").mkdir(exist_ok=True)

SCENES = [
    {
        "id": "s01", "title": "NGOBROL SAMA LAYAR", "tc": "0-24",
        "naskah": ("Gue Leo. Tadi malam gue ngobrol sama layar HP. Yang jawab bukan manusia, tapi AI. "
                   "Namanya NEX. Bisa bantu nulis, bikin gambar, sampai video. "
                   "Santai, dia belum bakal ngambil alih dunia... kayaknya. "
                   "Nah, pertanyaan 'bisa nggak sih mesin berpikir' itu udah ditanyain manusia "
                   "lebih dari tujuh puluh tahun lalu. Yuk, gue buka Buku Waktu, NEX ikut."),
        "emosi": ("santai, sedikit menggoda; 'kayaknya' menggantung lucu; perlambat di 'lebih dari tujuh puluh "
                  "tahun lalu'; naikkan penasaran di kalimat terakhir; jeda satu ketukan setelah "
                  "'bisa nggak sih mesin berpikir'"),
        "caption": ["GUE LEO", "INI NEX", "70 TAHUN LALU"],
    },
    {
        "id": "s02", "title": "ALAN TURING 1950", "tc": "24-54",
        "naskah": ("Tahun 1950, matematikawan Inggris Alan Turing nulis paper dengan satu pertanyaan gede: "
                   "bisa nggak sih mesin berpikir? Terus dia bikin tes: ngobrol sama mesin lewat teks. "
                   "Kalau dalam lima menit kita nggak bisa bedain mana mesin mana manusia, "
                   "ya anggap aja dia bisa mikir. Simpel, kan? Nggak juga. "
                   "Tes itu sekarang terkenal sebagai Turing Test. "
                   "Sayangnya, Turing wafat tahun 1954, sebelum jawabannya ketemu."),
        "emosi": ("tenang, jelas, sedikit hormat; punchline 'Simpel, kan? Nggak juga.' cepat-kering lalu normal; "
                  "perlambat di kalimat 1954"),
        "caption": ["1950", "ALAN TURING", "TES TURING", "1954"],
    },
    {
        "id": "s03", "title": "DARTMOUTH 1956: AI PUNYA NAMA", "tc": "54-90",
        "naskah": ("Terus, 31 Agustus 1955, empat ilmuwan ngirim proposal buat seminar musim panas: "
                   "John McCarthy, Marvin Minsky, Nathaniel Rochester, dan Claude Shannon. "
                   "Nah, yang nyiptain nama artificial intelligence itu McCarthy. "
                   "Jadi AI itu nama bidang, bukan nama robot, ya. "
                   "Musim panas 1956, di Dartmouth College, sekitar dua puluh ilmuwan ngumpul hampir dua bulan. "
                   "Dari situ, AI resmi punya nama. Newell dan Simon juga nunjukin Logic Theorist, "
                   "program yang bisa membuktikan teorema matematika. Buat tahun segitu, itu udah kayak sulap."),
        "emosi": ("kagum, tempo naik; 4 nama jelas dengan jeda tipis; jeda satu ketukan setelah 'artificial "
                  "intelligence'; punchline 'bukan nama robot, ya' selipan ringan; tekankan 'AI resmi punya "
                  "nama' dan 'kayak sulap'"),
        "caption": ["31 AGUSTUS 1955", "4 ILMUWAN", "DARTMOUTH 1956", "AI PUNYA NAMA", "LOGIC THEORIST"],
    },
    {
        "id": "s04", "title": "ELIZA 1966 & MUSIM DINGIN AI", "tc": "90-116",
        "naskah": ("Awalnya semua seru. Tahun 1966, Joseph Weizenbaum di MIT bikin ELIZA, program ngobrol pertama. "
                   "Modalnya cuma nyocokin kata, kayak temen yang jawabnya 'iya' doang, "
                   "tapi banyak orang ngerasa didengerin. Weizenbaum sendiri sampai kaget. "
                   "Tapi janji-janji besarnya nggak terwujud, dana penelitian dipotong, dan AI masuk musim dingin. "
                   "Mirip HP lo pas kena mode hemat baterai. Banyak orang bilang, mimpi kosong."),
        "emosi": ("playful lalu melambat dan sepi mulai 'Tapi janji-janji besarnya...'; 'musim dingin' pelan "
                  "dan dingin; punchline 'mode hemat baterai' selipan ringan"),
        "caption": ["1966", "ELIZA", "MUSIM DINGIN AI", "MODE HEMAT"],
    },
    {
        "id": "s05", "title": "DEEP BLUE 1997", "tc": "116-144",
        "naskah": ("Musim dinginnya mencair tahun 1997. Komputer IBM, Deep Blue, hadapi juara dunia catur "
                   "Garry Kasparov. Skornya tiga setengah lawan dua setengah, menang buat mesin. "
                   "Ini pertama kalinya komputer ngalahin juara dunia catur di pertandingan resmi. "
                   "Tapi jujur aja, Deep Blue belum belajar apa-apa. Dia cuma ngitung ratusan juta posisi "
                   "catur tiap detik. Jadi ya kayak kalkulator raksasa yang jago catur, bukan yang beneran mikir."),
        "emosi": ("bersemangat; jeda satu ketukan setelah 'menang buat mesin'; 'Tapi jujur aja...' setengah "
                  "bercanda; punchline kalkulator ringan lalu jeda"),
        "caption": ["1997", "DEEP BLUE", "3,5 - 2,5", "RATUSAN JUTA POSISI"],
    },
    {
        "id": "s06", "title": "MESIN BELAJAR: ALEXNET & ALPHAGO", "tc": "144-174",
        "naskah": ("Lompatan beneran terjadi pas mesin belajar dari data. Tahun 2012, tim Geoffrey Hinton di "
                   "Toronto bikin AlexNet, menang telak di lomba pengenalan gambar ImageNet. Mesin akhirnya "
                   "bisa 'liat'. Terus tahun 2016, AlphaGo buatan DeepMind, lab yang didirikan Demis Hassabis, "
                   "ngalahin juara dunia Go Lee Sedol empat lawan satu. Dua ratus juta orang nonton. "
                   "Buat pertandingan papan Go, itu gila. Mesin udah nggak cuma diatur. Dia bisa belajar sendiri."),
        "emosi": ("makin bersemangat; tekankan 'belajar dari data' dan 'bisa belajar sendiri'; punchline "
                  "'itu gila' selipan ringan; kalimat terakhir tegas + jeda"),
        "caption": ["2012", "ALEXNET", "2016", "ALPHAGO", "4 - 1", "BELAJAR SENDIRI"],
    },
    {
        "id": "s07", "title": "TRANSFORMER 2017 & CHATGPT 2022", "tc": "174-210",
        "naskah": ("Tahun 2017, delapan peneliti di Google nerbitin paper berjudul Attention Is All You Need. "
                   "Arsitekturnya disebut Transformer, dan jadi fondasi hampir semua AI sekarang. "
                   "Tapi bukan robot Transformer yang di film itu ya, yang bisa berubah jadi truk. "
                   "Ini Transformer versi ngitung, isinya tumpukan angka dan panah, nggak bisa berubah jadi "
                   "apa-apa. Terus, tanggal 30 November 2022, OpenAI luncurin ChatGPT. "
                   "Satu juta pemakai dalam lima hari. Seratus juta orang dalam dua bulan. "
                   "Jadi aplikasi yang paling cepet diambil orang di dunia. Serius."),
        "emosi": ("kagum, tempo naik; punchline robot truk datar-cepat, jeda pendek setelah 'truk', balik "
                  "normal; jeda tipis antar statistik; 'Serius.' pendek dan datar"),
        "caption": ["2017", "TRANSFORMER", "BUKAN YANG ITU", "30 NOVEMBER 2022", "CHATGPT", "100 JUTA ORANG"],
    },
    {
        "id": "s08", "title": "ZAMAN SEKARANG", "tc": "210-243",
        "naskah": ("Dan sekarang? AI ada di mana-mana. GPT dari OpenAI, Gemini dari Google, Claude dari "
                   "Anthropic: semuanya bisa baca gambar, dengar suara, ngomong, dan nulis kode. "
                   "Ada AI agent yang bisa nyuruh komputer sendiri, ada yang bikin gambar dan video. "
                   "Versi baru keluar tiap beberapa bulan, kadang lo belum sempet update, udah ada yang lebih "
                   "baru. Tapi inget: AI tetep bisa salah dengan percaya diri. Kayak orang ngeyel, padahal "
                   "jawabannya ngawur. Nggak semua jawabannya bener."),
        "emosi": ("cepat tapi rapi; 'belum sempet update' mengeluh bercanda; nada turun tulus di 'bisa salah "
                  "dengan percaya diri'; punchline 'Kayak orang ngeyel' ringan lalu serius"),
        "caption": ["SEKARANG", "MULTIMODA", "AI AGENT", "BISA SALAH"],
    },
    {
        "id": "s09", "title": "PENUTUP", "tc": "243-263",
        "naskah": ("Jadi AI bukan sihir yang muncul dadakan. Dia hasil lebih dari tujuh puluh tahun kerja "
                   "banyak orang: dari pertanyaan Turing, nama di Dartmouth, sampai layar di tangan lo. "
                   "Lo boleh kagum, boleh pake. Tapi jangan percaya mentah-mentah. "
                   "Karena yang megang kendali, tetep harus manusia."),
        "emosi": ("pelan, hangat, reflektif, jangan berbisik; jeda satu ketukan sebelum 'Karena yang megang "
                  "kendali'; kalimat terakhir tegas tapi lembut"),
        "caption": ["BUKAN SIHIR", "70 TAHUN", "KENDALI MANUSIA"],
    },
]

# --- fonetik untuk TTS sesuai brief (naskah tetap ejaan aslinya) ---
PHONETIC = [
    ("Attention Is All You Need", "atensyen is ol yu niid"),
    ("Turing Test", "Tyu-ring Test"), ("Turing", "Tyu-ring"),
    ("DeepMind", "Dip-maind"), ("Deep Blue", "Dip-blu"),
    ("ImageNet", "E-maj-net"), ("AlexNet", "A-leks-net"),
    ("AlphaGo", "Al-fa-go"), ("Weizenbaum", "Wai-zen-baum"),
    ("ELIZA", "E-li-za"), ("Kasparov", "Kas-pa-rov"),
    ("McCarthy", "Mek-kar-ti"), ("Rochester", "Ro-ces-ter"),
    ("Shannon", "Sya-non"), ("Minsky", "Min-ski"),
    ("Hassabis", "Ha-sa-bis"), ("Lee Sedol", "Li Se-dol"),
    ("Transformer", "trans-for-mer"), ("Anthropic", "An-tro-pik"),
]
BEAT = ["mesin berpikir", "artificial intelligence", "menang buat mesin", "bisa belajar sendiri"]
for _s in SCENES:
    t = _s["naskah"].replace("'", "").replace("\u2018", "").replace("\u2019", "").replace('"', "")
    for _a, _b in PHONETIC:
        t = t.replace(_a, _b)
    for _w in BEAT:                                   # jeda satu ketukan setelah frasa kunci
        _m = re.search(re.escape(_w) + r"[\w'-]*", t)
        if _m:
            t = t[:_m.end()] + " \u2026" + t[_m.end():]
    t = re.sub(r"\.(?= Karena yang megang)", ". \u2026", t)   # jeda sebelum kalimat penutup
    _s["tts"] = t

WPM_LOW, WPM_HIGH = 125, 135
total_words = 0
print(f"{'adegan':7} {'kata':>5} {'karakter':>9} {'estimasi':>12}  judul")
for s in SCENES:
    words = len(re.findall(r"[^\s]+", s["naskah"]))
    total_words += words
    lo, hi = words / WPM_HIGH * 60, words / WPM_LOW * 60
    s["words"], s["estSec"] = words, [round(lo, 1), round(hi, 1)]
    (OUT / "tts" / f"{s['id']}.txt").write_text(s["tts"] + "\n", encoding="utf-8")
    print(f"{s['id']:7} {words:5} {len(s['naskah']):9} {lo:6.1f}-{hi:6.1f}s  {s['title']}")

lo_all = total_words / WPM_HIGH * 60
hi_all = total_words / WPM_LOW * 60
print(f"{'TOTAL':7} {total_words:5} {sum(len(s['naskah']) for s in SCENES):9} {lo_all:6.1f}-{hi_all:6.1f}s")
print(f"target user 255-275s -> {'TERPENUHI' if lo_all >= 250 and hi_all <= 285 else 'atur tempo/jeda saat build_vo'}")

(OUT / "naskah.txt").write_text(
    "\n\n".join(f"[{s['id']} — {s['title']} | {s['tc']} dtk]\n{s['naskah']}" for s in SCENES) + "\n",
    encoding="utf-8")
(OUT / "naskah.json").write_text(json.dumps({"title": "AI: MESIN YANG BELAJAR BERPIKIR",
                                            "wpm": [WPM_LOW, WPM_HIGH], "totalWords": total_words,
                                            "estSec": [round(lo_all, 1), round(hi_all, 1)], "scenes": SCENES},
                                           indent=2, ensure_ascii=False) + "\n", encoding="utf-8")
print("\ntertulis: produksi/naskah.txt, produksi/naskah.json, produksi/tts/s01..s09.txt")
