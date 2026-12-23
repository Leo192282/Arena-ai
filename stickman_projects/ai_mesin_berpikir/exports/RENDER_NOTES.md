# AI: MESIN YANG BELAJAR BERPIKIR — catatan render (revisi 3)

## File final
- `exports/AI_MESIN_YANG_BELAJAR_BERPIKIR_1080p.mp4`
- 1080 × 1920 (9:16), H.264, 30 fps, **219,17 detik**, 87 MB
- Audio AAC 192 kbps stereo: narasi (VO Leo) + musik latar + SFX sintetis; mix di-loudnorm ke −16 LUFS
- Backend: Three.js — semua visual dari kode, tanpa AI image/video generator

## Yang berubah di revisi 3 (menjawab catatan review)
1. **Sinkron subtitle ↔ suara.** Timing kata lama masih perkiraan global (median galat ±0,83 detik, maks 4,2 detik) — itu sebabnya caption terasa kecepatan/kelamaan. Sekarang dipakai `tools/align2.py`: semua jeda (189) dideteksi dari gelombang suara, lalu dipetakan ke batas kata secara berurutan (147 jeda jadi jangkar). Caption lalu dirapikan `tools/caption_fix.py`: 1–3 kata per kartu, durasi tampil minimum 0,62 detik, median 1,17 detik (sebelumnya median 0,72 detik, ada yang cuma 0,14 detik).
2. **Karakter utama sesuai gambar referensi.** Leo sekarang: kepala putih, outline tebal, rambut cokelat bervolume, kacamata bulat besar, hoodie oranye dengan kerah + tali putih, tali selempang biru dan tas dengan tutup + gesper. (Gaya ini khusus Leo & NEX; tokoh sejarah tetap didesain beda sesuai orangnya — jas, jubah, jenggot, topi, warna kulit.)
3. **Kamera per tokoh.** Semua blok kamera diubah dari gerak menggeser panjang (banyak frame kosong) menjadi potongan shot bertimecode: tiap tokoh punya shot sendiri saat namanya disebut. Kata kunci `at()` yang salah/tidak ada (`janji`, `mana`, `mentah`, `nulis` ke-2, `Tahun` ke-2) ditemukan & diperbaiki — sebelumnya ini membuat kamera melompat ke waktu 0.
4. **SFX per adegan.** `tools/audio_bed.py` ditulis ulang: notifikasi HP & buku (s00), mesin ketik & bel 1954 (s01), pena + kerumunan Dartmouth (s02), beep terminal + tik ELIZA + angin musim dingin (s03), hum Deep Blue + klik bidak + derap angka (s04), shutter + batu Go + sorak (s05), keyboard + notifikasi 1 juta/100 juta (s06), klik UI + buzz "bisa salah" (s07), halaman ditutup + akor penutup (s08). Semua sintetis (numpy), tanpa aset berhak cipta.

## Struktur adegan
| Adegan | Rentang (s) | Isi |
|---|---|---|
| s00 | 0,00–22,43 | Leo + NEX di kamar, Buku Waktu |
| s01 | 22,43–49,93 | Turing 1950, tes Turing, 1954 |
| s02 | 49,93–76,90 | Proposal 31 Agustus 1955 + Dartmouth 1956 |
| s03 | 76,90–99,13 | ELIZA 1966 + musim dingin AI |
| s04 | 99,13–123,20 | Deep Blue 1997, skor 3,5 — 2,5 |
| s05 | 123,20–148,73 | AlexNet 2012 + AlphaGo 2016, NEX menyala penuh |
| s06 | 148,73–172,17 | Transformer 2017 + ChatGPT 2022 |
| s07 | 172,17–198,23 | Sekarang: multimoda, AI agent, "bisa salah" |
| s08 | 198,23–219,17 | Penutup + title card |

## QC
- `blackdetect` ≥ 0,3 s: **0 frame hitam**; `freezedetect` ≥ 1,2 s: **0 frame beku**.
- Durasi kontainer 219,167 s = durasi narasi 219,168 s.
- Audio: mean −18,3 dB, peak −5,0 dB (setelah loudnorm −16 LUFS).
- Cek visual: `render/qc/sheet_01.jpg`, `sheet_02.jpg`, `final_sheet.jpg`.

## Berkas pendukung
- Naskah `script.txt` · transkrip kata `words.json` (baru) · kalimat `sentences.json` · caption `captions.json`
- Alignment: `tools/align2.py` · caption: `tools/caption_fix.py` · audio: `tools/audio_bed.py`
- Audio kerja: `audio/narration.mp3`, `audio/mix.wav`, `audio/mix_final.wav`

## Kendala jujur
- Render 1080p pakai WebGL software ≈ 1,1 detik/frame → satu pass penuh ±1 jam 52 menit. Perubahan kecil di satu adegan cukup dirender ulang per adegan (`sa.py render <project> --scenes s05`, ±10–13 menit).
- Adegan yang masih paling lemah: **s05** (bar chart ImageNet masih di luar frame saat shot kelompok) dan **s03** (shot terminal ELIZA memotong tokoh di tepi kiri).
