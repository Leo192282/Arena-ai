# rel_kereta — "2 Milimeter di Rel Kereta" (revisi besar)

Ide #2 dari `stickman_projects/IDE_CERITA.md`, versi panjang. Revisi mengikuti 5 catatan penonton:
opening lebih kuat, variasi adegan, efek suara + musik, subtitle lebih tegas, ending yang menutup.

## Struktur (9 adegan, 91,7 dtk)
| Adegan | Isi | Durasi |
|---|---|---|
| s00 | HOOK: celah 2 mm + judul layar "2 MILIMETER" | 0,0–6,2 |
| s01 | Setahun lalu: lokasi kerja, palu & percikan, rekan kerja | 6,2–13,4 |
| s02 | Mandor keras: aturan "tanpa celah", lalu meledak | 13,4–23,2 |
| s03 | Diejek "tukang bikin masalah", tetap bekerja sepanjang jalur | 23,2–32,7 |
| s04 | Malam: mandor membongkar celah; pagi: dia membuatnya lagi | 32,7–42,0 |
| s05 | Siang membara: kereta melaju, rel melengkung, gerbong keluar jalur | 42,0–60,3 |
| s06 | Penjelasan: baja memuai, 2 mm = ruang yang disengaja | 60,3–74,2 |
| s07 | Kantor: dipanggil, bukan untuk dipecat | 74,2–82,1 |
| s08 | ENDING: kereta melintas mulus di rel selesai + CTA komentar | 82,1–91,7 |

## Yang berubah dari versi sebelumnya (v4, 66 dtk)
1. **Opening**: narasi dibuka hook "Cuma dua milimeter…" + judul besar di layar 3 detik pertama (overlay Canvas di adegan s00).
2. **Variasi**: 9 adegan (dari 6), shot lebih banyak per adegan, tambah proses kerja (palu, percikan, gerobak alat, tiang sinyal),
   malam→fajar, siang membara, kantor, dan golden hour. Kamera memakai posisi eksplisit (`cam.at`) supaya tak menembus geometri.
3. **Audio**: `tools/audio_bed.py` menyintesis musik latar (pad+arpeggio+kick, 74 BPM) dan SFX
   (palu, kerikil, jangkrik, besi dibongkar, rumble kereta + klakson, decit rem, benturan, whoosh transisi),
   lalu dicampur ke narasi → `audio/mix.wav`.
4. **Subtitle**: ukuran 6,8% lebar, weight 800, posisi y 0,795, outline lebih tebal; kata kunci
   (milimeter, anjlok, ular, bukan, ruang, komentar) diberi warna kuning `#ffd23f` lewat flag `hl`.
5. **Ending**: adegan s08 — kereta melintas mulus di rel yang sudah selesai, dua tokoh menonton,
   teks kesimpulan + "KOMENTAR DI BAWAH 👇".

## Produksi
- Narasi 205 kata / 91,66 dtk, suara laki-laki (voice-02), timing estimasi dari jeda audio (±0,25 dtk).
- 720×1280 @30fps, backend three, 121 chunk caption.
- Audio akhir: `audio/mix.wav` (narasi + musik + SFX), di-mux ke video tanpa render ulang.

## Catatan
- Jendela kantor (s07) masih dekorasi datar; kereta di luar hanya bayangan yang lewat di luar dinding.
- Beberapa wide shot rel masih terasa polos (bukaan langit besar) — bisa ditambah bukit/pohon bila diminta.

## Cara reproduksi audio akhir
```bash
source ~/.local/share/sa-sandbox/env.sh
python3 stickman_projects/rel_kereta/tools/audio_bed.py stickman_projects/rel_kereta   # → audio/mix.wav
ffmpeg -i exports/<render>.mp4 -i audio/mix.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -t 91.667 out.mp4
```
`audio/mix.wav` tidak di-commit (turunan, 8,8 MB) — dibuat ulang oleh skrip di atas (butuh numpy).

## Hasil akhir
`exports/celah_dua_milimeter_720p_v6.mp4` — 91,6 dtk, 720×1280, 27 MB, AAC 48 kHz.
QC: hanya WARN `pix_fmt yuvj420p` (sama seperti ekspor sebelumnya).

## Kekurangan yang masih ada
- Shot detail sambungan rel di s05/s06 masih dominan rel lurus; lengkungan 13° terbaca tipis dari kamera rendah.
- Wide shot langit masih polos (bukit saja).
- Emoji tidak dipakai di teks layar (font headless tidak punya glyph) — CTA memakai "KOMENTAR DI BAWAH!".
