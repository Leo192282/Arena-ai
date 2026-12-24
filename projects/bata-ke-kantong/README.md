# DARI BATA KE KANTONG LO

Video vertikal 9:16 (1080×1920, 30 fps), Three.js 3D, narator Leo. Status: **pratinjau Adegan 1, menunggu persetujuan**.

| Berkas | Isi |
|---|---|
| `naskah/narasi.json` | naskah persis dari brief (363 kata, 8 adegan) |
| `naskah/transkrip.txt` | transkrip dengan waktu per adegan |
| `audio/mentah/s1..s8.wav` | rekaman suara asli |
| `audio/voice_master.wav` | narasi yang sudah dirapikan (175 s); tidak disimpan di git, dibuat ulang oleh `tools/suara.py` |
| `pratinjau/` | pratinjau Adegan 1, tiga kamera, narasi lengkap |
| `web/` | dunia 3D: `rig.js` (Leo, terkunci), `kamar.js`, `kota.js` (Manhattan 1973), `ponsel.js`, `props.js` (Buku Waktu), `adegan1.js` |

Urutan kerja:

```
bash tools/pasang_alat.sh                      # alat ke /tmp/t, tanpa root
export PATH=/tmp/t/venv/bin:/tmp/t/bin:$PATH LD_LIBRARY_PATH=/tmp/t/libs/lib:/tmp/t/libs
python tools/selaras_kata.py                   # waktu kata dari rekaman (butuh pip install espeakng_loader)
python tools/suara.py                          # rapatkan jeda, tempo 1,12x, master + timeline + transkrip
python tools/musik.py                          # musik latar + narasi, tanpa efek suara
node tools/render.mjs <folder> 0-463           # frame Adegan 1
bash tools/gabung.sh <folder> <keluaran.mp4> 20
```

Kamera untuk `render.mjs`: `path` (kamera film), `depan`, `samping45`, `atas`.
