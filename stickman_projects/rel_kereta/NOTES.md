# rel_kereta — "Celah Dua Milimeter di Rel Kereta"

Ide #2 dari `stickman_projects/IDE_CERITA.md`, versi panjang (~66 dtk).

## Konsep
Hook: seorang pekerja rel menyisakan celah 2 mm di setiap sambungan, mandornya marah besar.
Eskalasi: semua menertawakan; mandor membongkar celah itu tiap malam, dia membuatnya lagi tiap pagi.
Insiden: siang membara, rel di jalur sebelah melengkung dan gerbong terakhir keluar jalur.
Twist: baja memuai saat panas — 2 mm itu ruang agar rel tetap lurus. Dia dipanggil ke kantor, bukan untuk dipecat.

## Data produksi
- Narasi 66,2 dtk, 129 kata, suara laki-laki (voice-01)
- 6 adegan, 720x1280 @30fps, backend three
- 15 kalimat → timing estimasi dari jeda audio (`sa.py align`), akurasi ±0.25 dtk
- Caption 2 kata; transisi whip/crossfade/flash/dip

## Pembagian adegan
| Adegan | Isi | Durasi |
|---|---|---|
| s01 | Celah dipasang, mandor marah | 0.0–10.1s |
| s02 | Pekerja lain menertawakan | 10.1–19.2s |
| s03 | Malam: mandor membongkar, dia membuat lagi | 19.2–25.4s |
| s04 | Siang membara: kereta melaju, rel melengkung, gerbong keluar jalur | 25.4–39.6s |
| s05 | Penjelasan: baja memuai, dua milimeter = ruang | 39.6–55.7s |
| s06 | Kantor: bukan dipecat; penutup | 55.7–66.2s |

## Catatan revisi
- v1–v3: perbaikan kamera (beberapa shot menembus geometri / kereta tidak ter-frame)
- v4 (final): kamera s06 dilebarkan agar dua tokoh utuh, jabat tangan terlihat
- Sisa kekurangan yang diketahui: jendela kantor tidak transparan sehingga kereta yang lewat
  di luar tidak terlihat dari dalam; beberapa wide shot rel terasa polos
