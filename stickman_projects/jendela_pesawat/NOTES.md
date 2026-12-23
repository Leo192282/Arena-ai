# Lubang Kecil di Jendela Pesawat — catatan produksi

**Durasi** 83,13 dtk · 720×1280 (9:16) · 30 fps · H.264 + AAC mono
**Narasi** Bahasa Indonesia, suara laki-laki · 188 kata / 20 kalimat
**Sumber fakta** Smithsonian (howthingsfly.si.edu) & Airbus — bleed hole di panel tengah, tiga panel akrilik, ±8 psi, −50 °C, fungsi buang uap air.

## Hasil
- `exports/lubang_jendela_pesawat_720p_v4final.mp4` — versi final (video + audio bed lengkap).

## Struktur 10 adegan
| # | Waktu | Isi |
|---|-------|-----|
| s00 | 0–4,2 | Hook: close-up jendela, penumpang mengamati lubang, judul "FAKTA DI BALIK JENDELA" |
| s01 | 4,2–12,5 | Penumpang menemukan lubang → mengira kaca retak → panik |
| s02 | 12,5–16,9 | Menekan tombol, pramugari datang, menunjuk jendela |
| s03 | 16,9–29,5 | Diagram: tiga panel akrilik (scratch / tengah berlubang / luar) |
| s04 | 29,5–37,5 | 11.000 m: udara tipis, siluet pesawat, badge −50 °C |
| s05 | 37,5–41,7 | Diagram tekanan: kabin (panah kuning) vs luar (panah biru) |
| s06 | 41,7–53,9 | Lubang menyalurkan tekanan → panel luar memikul beban |
| s07 | 53,9–66,3 | Uap air dibuang; tanpa itu rongga berembun lalu membeku |
| s08 | 66,3–73,6 | Terungkap: bleed hole (± 1 mm), inset pembesaran |
| s09 | 73,6–83,1 | Penutup: bukan kerusakan + CTA komentar + sumber |

## Keputusan teknis
- Adegan penjelasan (s03, s05, s06, s07) **bukan 3D penuh**: geometri diagram digambar di kanvas (`scenes/lib/diagram.js`) di atas latar 3D gelap. Alasannya: panel 3D tipis selalu terbaca sebagai garis saat kamera diputar, sedangkan diagram kanvas selalu terbaca di 9:16.
- `scenes/lib/aircraft.js`: `cabin()` (kabin 3,4×9 m, jendela x≈−1,7), `windowRig()`, `backdrop()`, `label()`, `leader()`.
- Catatan penting: font overlay **wajib** menyertakan keluarga `Poppins` (`'... Poppins, Arial, sans-serif'`); `'sans-serif'` saja tidak dirender di sandbox.
- Kamera kabin harus `x ≤ 1,45` dan `z ≤ 3,95` — di luar itu kamera menembus dinding kamar (frame jadi abu-abu rata).
- Jok baris depan (`rows` di `cabin()`) dihapus karena menghalangi kamera.

## Reproduksi audio
```bash
cd stickman_projects/jendela_pesawat
python3 tools/audio_bed.py .                     # → audio/mix.wav (narasi + hum kabin + pad + SFX)
ffmpeg -y -i exports/lubang_jendela_pesawat_720p_final.mp4 -i audio/mix.wav \
  -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -t 83.13 /tmp/final.mp4
```
`audio_bed.py` menurunkan waktu SFX dari `words.json` (`whoosh` tiap ganti adegan, `ding` saat tiga panel muncul & saat "bleed", `boom` saat beda tekanan, `airflow` saat udara lewat lubang, `shimmer` saat membeku).

## Kekurangan yang masih ada
1. Karakter tetap bergaya kartun 2,5D (kepala besar) — belum seperti referensi "Dear Passengers" yang realistis.
2. Diagram s03–s07 statis (kamera hampir tidak bergerak); yang bergerak hanya panah, titik uap air, dan cincin lubang.
3. Latar kabin abu-abu polos, tanpa detail kursi penumpang lain, bagasi, atau cahaya jendela yang jatuh ke wajah.
4. Inset "BLEED HOLE" hanya muncul di s08; hook s00 tidak punya penanda lubang serupa.
5. Belum ada gerakan tangan benar-benar menyentuh kaca (hanya `reach` mendekat).


## Revisi v2 (menanggapi catatan penilai 7,5/10)
1. **Hook 3 detik**: band kuning "PERNAH LIHAT LUBANG KECIL INI?" di 0–1,8 dtk, lalu
   "JANGAN SALAH KIRA / LUBANG INI MENYELAMATKAN JENDELA", kamera snap-zoom lalu menutup
   ke lubang dengan cincin kuning berdenyut.
2. **Gerak karakter**: pose berganti tiap 1–1,5 dtk di s01/s02/s08/s09
   (think → pointUp → scared → surprised → handsHips → shrug → cheer → wave) + `turn` + `face`.
3. **Diagram tidak monoton**: adegan diagram kini punya zoom/fokus bertahap
   (`zoom`, `focus` di `drawSection`) dan chevron aliran udara bergerak.
4. **Zoom + aliran udara**: s03 ditutup dengan zoom ke panel tengah + aliran masuk;
   s06/s07 dorong pelan; panah tekanan tetap ada di s05.
5. **CTA komentar diperbesar**: kotak kuning "BARU TAHU FUNGSINYA? / TULIS DI KOMENTAR"
   di 8 detik terakhir (bukan teks kecil lagi).
6. **Klarifikasi fakta** (sesuai catatan): lubang hanya **menyamakan tekanan kabin dengan
   rongga antarpanel**, bukan membuang udara kabin ke luar — ditulis eksplisit di catatan
   diagram s06/s07.

### Perbaikan teknis pendukung
- `scenes/lib/beats.js`: waktu absolut titik narasi (hasil snap jeda napas). Semua cue
  (`at(...)`) diganti `local(b.<titik>, START)` supaya tidak telat ~2 dtk seperti timing
  kata "estimated".
- `drawSection` sekarang punya `zoom`, `focus`, `note`, `badge`, tinggi panel diklem
  (0,235–0,70 H) agar tidak menabrak area subtitle.
- Font overlay wajib menyertakan `Poppins` (lihat catatan di atas).
