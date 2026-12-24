# DARI BATA KE KANTONG LO

Video vertikal 9:16 (1080×1920, 30 fps), Three.js 3D, narator Leo. Durasi 175 detik, 8 adegan. Hasil akhir: `hasil/dari-bata-ke-kantong-lo.mp4`.

| Berkas | Isi |
|---|---|
| `naskah/narasi.json` | naskah final, 8 adegan; satu perubahan yang disetujui: Adegan 6 "dalam setahun" jadi "dalam tiga bulan" |
| `naskah/transkrip.txt` | transkrip dengan waktu per adegan |
| `web/timeline.json` | waktu per kata, hasil penyelarasan rekaman suara |
| `audio/mentah/s1..s8.wav` | rekaman suara asli |
| `audio/voice_master.wav` | narasi yang sudah dirapikan (175 s); tidak disimpan di git, dibuat ulang oleh `tools/suara.py` |
| `hasil/` | video akhir dan lembar kontak |
| `pratinjau/` | pratinjau Adegan 1, tiga kamera, narasi lengkap |
| `web/` | dunia 3D: `rig.js` (Leo, terkunci), `kamar.js`, `kota.js` (Manhattan 1973), `ponsel.js`, `ponsel2.js` (HP bersejarah), `tokoh.js` (kostum tokoh), `bagian.js` (komponen HP), `partikel.js`, `barang.js`, `props.js` (Buku Waktu), `adegan1.js` sampai `adegan6_8.js` |

Urutan kerja:

```
bash tools/pasang_alat.sh                      # alat ke /tmp/t, tanpa root
export PATH=/tmp/t/venv/bin:/tmp/t/bin:$PATH LD_LIBRARY_PATH=/tmp/t/libs/lib:/tmp/t/libs
python tools/selaras_kata.py                   # waktu kata dari rekaman (butuh pip install espeakng_loader)
python tools/suara.py                          # rapatkan jeda, tempo 1,03x (hampir natural), master + timeline + transkrip
python tools/bunyi.py                          # efek suara + musik latar + narasi
node tools/render.mjs <folder> 0-5253          # semua frame, sekitar 3 jam di 2 inti CPU (RESUME=1 untuk melanjutkan)
bash tools/gabung.sh <folder> <keluaran.mp4> 24
```

Kamera untuk `render.mjs`: `path` (kamera film), `depan`, `samping45`, `atas`.
