# AI: MESIN YANG BELAJAR BERPIKIR — catatan render

## File final
- `exports/AI_MESIN_YANG_BELAJAR_BERPIKIR_1080p.mp4`
- 1080 × 1920 (9:16), H.264, 30 fps, **219,17 detik**, ±115 MB
- Audio: AAC 192 kbps stereo, narasi + musik latar + SFX sintetis (mix sudah di-loudnorm ke −16 LUFS, true peak −1,5 dB)
- Backend: Three.js (semua visual dari kode, tanpa AI image/video generator)

## Struktur adegan (dari timeline.json)
| Adegan | Rentang (s) | Isi |
|---|---|---|
| s00 | 0,00–20,60 | Leo + NEX di kamar, Buku Waktu (1950–2022) |
| s01 | 20,60–47,60 | Alan Turing 1950, tes Turing, 1954 |
| s02 | 47,60–76,17 | Proposal 31 Agustus 1955 + Dartmouth 1956, Logic Theorist |
| s03 | 76,17–99,00 | ELIZA 1966 + musim dingin AI |
| s04 | 99,00–122,83 | Deep Blue vs Kasparov 1997, skor 3,5 — 2,5 |
| s05 | 122,83–149,67 | AlexNet 2012 + AlphaGo 2016 (4 — 1), NEX menyala penuh |
| s06 | 149,67–173,33 | Transformer 2017 (8 peneliti) + ChatGPT 2022 (100 juta) |
| s07 | 173,33–201,20 | Zaman sekarang: multimoda, AI agent, "bisa salah" |
| s08 | 201,20–219,17 | Penutup + title card (BUKAN SIHIR → KENDALI MANUSIA) |

## QC yang sudah dijalankan
- `sa.py qc`: durasi kontainer = durasi narasi, 1 audio stream, hanya WARN `pix_fmt yuvj420p` (tidak berpengaruh setelah re-mux ke yuv420p).
- `blackdetect` ≥ 0,3 s: **0 frame hitam**.
- `freezedetect` ≥ 1,2 s: **0 frame beku**.
- Contact sheet: `render/qc/sheet_01.jpg`, `render/qc/sheet_02.jpg`, `render/qc/final_sheet.jpg`.

## Berkas pendukung
- Naskah: `script.txt` · Transkrip kata: `words.json` · Kalimat: `sentences.json`
- Transkrip rapi: `transcript.txt`
- Caption: `captions.json` (dipakai engine saat render)
- Audio: `audio/narration.mp3` (VO final), `audio/mix.wav`, `audio/mix_final.wav` (mix + loudnorm)
- Generator musik/SFX: `tools/audio_bed.py` (numpy, tanpa aset berhak cipta)

## Catatan jujur / kendala
- Render 1080p di sandbox memakai WebGL software: ±1,4 detik/frame → satu pass penuh ±2,5 jam. Karena itu preview "3 adegan tersulit" tidak sempat ditunggu sebelum render penuh; kalau ada adegan yang mau diganti, **cukup render ulang adegan itu** (`sa.py render <project> --scenes s05`), lalu encode + mux ulang (±10–15 menit per adegan).
- Adegan yang paling lemah secara visual saat ini: **s05** (zona Go masih terasa kosong, Lee Sedol agak terpotong) dan **s03** (dinding kamar ELIZA masih polos).
- Beberapa caption panjang bertumpuk dengan label (mis. "WEIZENBAUM" mendekati tepi kanan di s03).
