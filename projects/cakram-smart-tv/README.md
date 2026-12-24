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
| `web/scene1.js` | Adegan 1 |
| `pratinjau/` | Pratinjau untuk disetujui |

Alur: `tools/selaras_kata.py` (waktu kata), `tools/rakit_suara.py` (master + timeline), lalu
`node tools/render.mjs <folder> 0-369 [langkah] [path|depan|samping45|atas] [skala]`.

`PW_DIR` menunjuk folder berisi `node_modules/playwright`, `CHROMIUM` menunjuk berkas Chromium.
