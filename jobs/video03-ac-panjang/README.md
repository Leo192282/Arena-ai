# Video 03 — AC Panjang: "AC Bukan Bikin Dingin, Dia Mindahin Panas!"

Video vertikal 9:16 (1080×1920) untuk TikTok / YouTube Shorts. Durasi **1:49**,
render native 12 fps lalu diinterpolasi ke **30 fps** (minterpolate, tanpa
ghosting), narasi `voice-01` + SFX prosedural, **tanpa subtitle bakar** —
cerita tetap kebaca dari visual + tag komponen (bisa ditonton mute).

## Hasil

- `ac_panjang_final.mp4` — deliverable final (29.980.645 B,
  md5 `04f414dedd270bf8fb47ec65f505e9a3`): 1080×1920, 30/1 fps,
  3253 frame, 108,6 s, AAC 48 kHz, −12,7 LUFS, peak −2,9 dBFS.
- `ac_panjang_clean_master.mp4` — master bersih 12 fps native (tanpa audio).
- `ac_panjang_clean30.mp4` — master bersih 30 fps hasil interpolasi.
- `ac_panjang.mp4` — encode ber-caption (referensi saja, bukan deliverable).

## Cerita (12 baris, ~1:49)

1. **Hook**: kamar panas 32°, keringat kayak habis maraton.
2. **Evaporator + blower**: kotak putih di dalam rumah, koil dingin nyedot
   panas, blower niup udara dingin.
3. **Filter + sensor**: filter nyaring debu (kesaring keluar), sensor jaga
   suhu di angka yang disetel.
4. **Kompresor**: "jantung" AC yang nekan freon lewat pipa.
5. **Kondensor + kipas outdoor**: panas dibuang keluar jendela.
6. **Katup ekspansi**: bikin freon dingin lagi, evaporator nyuri panas.
7. **Punchline**: "AC bukan bikin dingin, dia mindahin panas, bro!"
8. **Air netes**: dari selang drain, bukan bocor.
9. **Perawatan**: filter dicuci tiap bulan biar adem terus.
10. **Recap**: semua komponen kerja sama.
11. **Pertanyaan penonton**: "AC kamarmu biasanya di angka berapa?"
12. **CTA**: like & subscribe untuk cerita lucu berikutnya + tease kulkas.

Render untuk durasi ini sengaja native 12 fps (hemat ~2,5× waktu CPU),
lalu diinterpolasi ke 30 fps di mastering — sama seperti rute septic gaul
(`septic_gaul_30fps.mp4`).

## Membangun ulang

Prasyarat runtime Arena: jalankan `local-runtime/setup_runtime.sh` sekali
(bikin venv `~/.venvs/3dv`, stub X11/GL, font kit, symlink), lalu di folder ini:

```bash
export PATH=$HOME/.venvs/3dv/bin:$PATH LD_LIBRARY_PATH=$HOME/.venvs/3dv/xstubs
export FR=$PWD/frames QA=$PWD/qa KIT_DEVICE=CPU
bash render.sh          # frame 540x960 SPP2, 2 proses, ~2,6 jam CPU
# upscale frames ke 1080x1920 (frames asli disimpan di frames540/)
bash vo_final.sh
bash finish.sh          # -> ac_panjang.mp4 + ac_panjang_clean_master.mp4
```

Lalu interpolasi 12→30 fps dan mux audio (tanpa subtitle bakar):

```bash
ffmpeg -y -i ac_panjang_clean_master.mp4 -vf "scale=540:960:flags=lanczos,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=fdiff:scd_threshold=10,scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p" -c:v libx264 -preset medium -crf 20 -color_primaries bt709 -color_trc bt709 -colorspace bt709 ac_panjang_clean30.mp4
ffmpeg -y -i ac_panjang_clean30.mp4 -i vo_final.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart ac_panjang_final.mp4
```

SFX dibangun prosedural oleh `local-runtime/sfx_ac2.py` (47 segmen: whoosh,
plip sensor, pompa kompresor, hiss katup ekspansi, tetesan drain, dll),
dicampur di bawah narasi ke `vo_proc.wav`.

Catatan: hasil `kitjob.py` = `108.6 1303 12`; hindari angka digit di
`script.txt` (post_encode menolak token digit) — tulis sebagai kata,
mis. "dua puluh empat derajat".
