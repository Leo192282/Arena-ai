# QC — DARI CAKRAM KE SMART TV

## File final
- Video: `exports/dari_cakram_ke_smart_tv_1080p_v1.mp4`
- Ukuran: 43,09 MB
- Durasi: **154,07 s** (2:34) — target 150–170 s ✓, batas maksimum 179 s ✓
- Resolusi: **1080 × 1920 (9:16 vertikal)** ✓, 30 fps ✓
- Video: H.264, ~2,06 Mbps | Audio: AAC 48 kHz mono, ~168 kbps
- Loudness: mean −16,1 dB, peak −0,8 dB (narasi jelas, tidak clipping)
- Backend 3D: **three** (Three.js headless + SwiftShader WebGL, software rendering). Blender/EEVEE tidak tersedia di sandbox (`hardware_ok:false`, tanpa GPU).
- Narasi: voice-05, 8 segmen VO, dirangkai `vo_assemble.py --gap 0,28`, naskah **tidak diubah** dari `script.txt`.
- Caption: 120 caption (1–3 kata) dari `captions.json`, style `y 0,795 • sizeRel 0,062 • weight 800`.
- Teks di layar hanya: tahun (1884/1926/1927/1936/1953), label tokoh (PAUL NIPKOW, JOHN LOGIE BAIRD, FARNSWORTH, ZWORYKIN, TIM BBC, INSINYUR RCA, SMART TV), caption, dan title card penutup. Tanpa SFX, tanpa partikel, tanpa musik latar.

## Struktur adegan
| Adegan | Mulai (s) | Selesai (s) | Durasi | Transisi masuk |
|---|---|---|---|---|
| s00 | 0.00 | 12.93 | 12.93 | cut |
| s01 | 12.93 | 31.10 | 18.17 | zoom |
| s02 | 31.10 | 48.30 | 17.20 | crossfade |
| s03 | 48.30 | 72.17 | 23.87 | crossfade |
| s04 | 72.17 | 93.23 | 21.07 | dip |
| s05 | 93.23 | 112.00 | 18.77 | crossfade |
| s06 | 112.00 | 132.33 | 20.33 | crossfade |
| s07 | 132.33 | 154.07 | 21.73 | dip |

## Cek aturan 12 poin
1. `sa.py check --test` dijalankan sebelum produksi; backend `three`, tanpa GPU/Blender ✓
2. Semua adegan = dunia 3D (lantai, dinding, benda berketebalan, cahaya + bayangan, kamera 3D bergerak/memotong) ✓
3. Tokoh terkunci: LEO (hoodie oranye "L", celana pendek hitam, sneakers putih, kacamata bulat, tas selempang biru, rambut hitam pendek) + Buku Waktu + 6 tokoh sejarah stickman berlabel ✓
4. Narator = suara Leo (voice-05, santai), naskah verbatim ✓
5. 8 adegan dengan caption 1–3 kata ✓
6. Sinkron kata kunci: "cakram berlubang" (s01), "1884" (s01), "1926" (s02), "1927" (s03), "1936" (s04), "1953" (s05), "smart TV" (s06), "bukan karya satu orang" (s07) — semua tepat waktu kata (startWord per adegan) ✓
7. Satu ide visual per adegan, teks layar terbatas ✓
8. Tanpa SFX/partikel ✓
9. Preview 3 sudut Adegan 1 sebelum render penuh (disetujui) ✓
10. QC setelah render (dokumen ini + contact sheet) ✓
11. Backend otomatis, tanpa memasang software tambahan ✓
12. Deliverable: MP4, durasi, backend, naskah, transkrip, QC, contact sheet ✓

## Catatan / batasan
- Ruang 3D dibuat sederhana (primitif + tekstur prosedural) karena render software; tidak ada bayangan ray-traced, hanya bayangan blob + ambient.
- Beberapa close-up masih memotong tokoh di tepi frame (efek frame 9:16 sempit); sudah diminimalkan, bukan kesalahan render.
- Belum ada musik latar (opsional, agar narasi tetap bersih).
- Frame tidak disimpan di repo (`.gitignore`: `stickman_projects/*/render/`). Kontak lembar & preview ada di `preview/`.

## Berkas pendukung
- Naskah: `script.txt` • Transkrip kata: `words.json`, `transcript.txt`
- Storyboard/timeline: `storyboard.json`, `timeline.json`
- Kode adegan: `scenes/s00.js` … `scenes/s07.js`, `scenes/lib/common.js`, `scenes/lib/leo.js`
- Contact sheet: `preview/contact_sheet.jpg` • Preview Adegan 1: `preview/adegan1_3sudut.jpg`
- Alat QC: `tools/qc.py` (ffprobe + contact sheet dari MP4)
