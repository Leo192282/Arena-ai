# DARI CAKRAM KE SMART TV

Video vertikal 1080x1920, 30 fps. Dunia 3D dibuat dengan kode (Three.js r160, WebGL). Tidak ada gambar atau video AI.

| Berkas | Isi |
|---|---|
| `naskah/narasi.json` | Narasi final, kata per kata |
| `naskah/transkrip.txt` | Transkrip berwaktu dari audio asli |
| `audio/s1..s8.wav` | Rekaman narator per adegan |
| `audio/voice_master.wav` | Master suara dengan jeda yang sudah dikunci |
| `web/timeline.json` | Waktu tiap kata, batas adegan, energi suara (gerak mulut) |
| `web/rig.js` | Model Leo. Satu-satunya definisi Leo, dipakai di semua adegan |
| `web/props.js` | Buku Waktu, TV modern, TV tabung, meja |
| `web/scene1.js` | Adegan 1 dan kamar Leo |
| `web/adegan2_4.js`, `web/adegan5_8.js` | Adegan 2 sampai 8 |
| `web/tokoh.js`, `web/set.js`, `web/alat.js`, `web/aksi.js` | Tokoh sejarah, ruangan, alat (cakram, kamera, penerima), gerakan berulang |
| `tools/bunyi.py` | Efek suara dan musik latar, disintesis dengan kode, waktunya dari `timeline.json` |
| `pratinjau/` | Pratinjau adegan 1 yang disetujui |
| `hasil/` | Video jadi dan lembar kontak |

Alur: `tools/selaras_kata.py` (waktu kata), `tools/rakit_suara.py` (master + timeline), lalu
`node tools/render.mjs <folder> 0-4745 [langkah] [path|depan|samping45|atas] [skala]`, `python tools/bunyi.py`, dan
`tools/gabung.sh <folder> hasil/dari-cakram-ke-smart-tv.mp4 22`. Alat render dipasang dengan `tools/pasang_alat.sh`.
Render penuh 4.746 frame butuh sekitar 2,7 jam di 2 inti CPU tanpa GPU. Keras lemahnya musik dan efek: variabel `GM` dan `GX`.

`PW_DIR` menunjuk folder berisi `node_modules/playwright`, `CHROMIUM` menunjuk berkas Chromium.
