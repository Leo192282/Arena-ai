# Video 04 — Kulkas Gaul: "Kulkas Bukan Bikin Dingin, Dia Mindahin Panas!"

Video vertikal 9:16 (1080×1920) untuk TikTok / YouTube Shorts. Durasi **2:06**,
render native 12 fps lalu diinterpolasi ke **30 fps** (minterpolate, tanpa
ghosting), narasi `voice-01` + SFX prosedural, **tanpa subtitle bakar** —
cerita tetap kebaca dari visual + tag komponen (bisa ditonton mute).

Episode lanjutan dari AC (video03): tease kulkas di akhir video AC ditebus di sini.

## Hasil

- `kulkas_gaul_final.mp4` — deliverable final (36.568.804 B,
  md5 `01af199cbf155f8383e32898f5e9ee33`): 1080×1920, 30/1 fps,
  3773 frame, 125,9 s, AAC 48 kHz, −12,8 LUFS, peak −1,7 dBFS.
- `kulkas_gaul_clean_master.mp4` — master bersih 12 fps native (tanpa audio).
- `kulkas_gaul_clean30.mp4` — master bersih 30 fps hasil interpolasi.
- `kulkas_gaul.mp4` — encode ber-caption (referensi saja, bukan deliverable).

## Cerita (12 baris, ~2:06)

1. **Hook**: tengah malem laper, buka kulkas, lampunya nyala kayak ketauan
   lagi ngemil diam-diam. Padahal tiap detik dia nyuri panas dari makananmu.
2. **Evaporator**: koil dingin di freezer nyedot panas, udara dingin muter
   terus, es krim nggak meleleh.
3. **Thermostat + lampu**: jaga suhu 3–4 derajat (termometer 20° → 4°),
   lampu nyala tiap pintu dibuka — buat pamer isi kulkas.
4. **Kompresor**: tabung item gede di belakang bawah, "jantung kulkas",
   nekan freon muterin satu putaran penuh.
5. **Kondensor**: koil anget di belakang — pantat kulkas panas karena panas
   makananmu dibuang diam-diam ke belakang.
6. **Pipa kapiler**: freon nyemprot lewat pipa sempit sampai dingin lagi,
   balik ke evaporator, nyuri panas lagi tanpa libur.
7. **Punchline**: "Kulkas bukan bikin dingin, bro! Dia mindahin panas dari
   makananmu ke udara dapur. Pencuri panas profesional!"
8. **Bukti**: dinding dalam ngembun, udara lembab didingin paksa sampai netes.
9. **Tips**: jangan buka-tutup pintu mulu (pintu kulkas ikut nge-waggle),
   atur suhu pas, listrik aman.
10. **Recap**: semua komponen kerja 24 jam nonstop — nggak tidur, nggak
    libur, nggak gajian.
11. **Pertanyaan penonton**: "Isi kulkasmu apa yang paling cepet habis duluan?"
12. **CTA**: like & subscribe + tease microwave buat episode berikutnya.

Visual khas episode ini: pintu kulkas beneran kebuka (engsel kanan, isi
kulkas kelihatan: kue, melon, telur, susu, es krim), lampu dalam nyala pas
pintu kebuka dan mati pas ketutup, panel "belakang kulkas" bergaya X-ray di
sebelah kanan (kompresor tabung item + koil kondensor + kipas), kamera tur
8 shot ngedeketin tiap komponen.

## Membangun ulang

Prasyarat runtime Arena: jalankan `local-runtime/setup_runtime.sh` sekali
(bikin venv `~/.venvs/3dv`, stub X11/GL, font kit, symlink), lalu di folder ini:

```bash
export PATH=$HOME/.venvs/3dv/bin:$PATH LD_LIBRARY_PATH=$HOME/.venvs/3dv/xstubs
export FR=$PWD/frames QA=$PWD/qa KIT_DEVICE=CPU
bash render.sh          # frame 540x960 SPP2, 2 proses, ~3,2 jam CPU (1511 frame)
# upscale frames ke 1080x1920 (frames asli disimpan di frames540/)
bash vo_final.sh
bash finish.sh          # -> kulkas_gaul.mp4 + kulkas_gaul_clean_master.mp4
```

Catatan: `captions.py` nyari `Baloo2.ttf` di folder job — pastikan file itu
ada (salin dari `../../kit/Baloo2.ttf` kalau belum), dan `finish.sh` punya
loop nunggu render yang `pgrep`-nya bisa nyangkut ke string di command-line
shell lain; jangan jalankan perintah dengan teks `kulkas_gaul.py anim` di
baris perintah saat finish jalan.

Lalu interpolasi 12→30 fps dan mux audio (tanpa subtitle bakar):

```bash
ffmpeg -y -i kulkas_gaul_clean_master.mp4 -vf "scale=540:960:flags=lanczos,minterpolate=fps=30:mi_mode=mci:mc_mode=aobmc:me_mode=bidir:vsbmc=1:scd=fdiff:scd_threshold=10,scale=1080:1920:flags=lanczos,setsar=1,format=yuv420p" -c:v libx264 -preset medium -crf 20 -color_primaries bt709 -color_trc bt709 -colorspace bt709 kulkas_gaul_clean30.mp4
ffmpeg -y -i kulkas_gaul_clean30.mp4 -i vo_final.wav -map 0:v -map 1:a -c:v copy -c:a aac -b:a 192k -ar 48000 -movflags +faststart kulkas_gaul_final.mp4
```

SFX dibangun prosedural oleh `local-runtime/sfx_kulkas.py` (57 segmen:
klik pintu + whoosh ayunan pintu, ding lampu, pompa kompresor 65 Hz,
hiss kapiler, plip tetesan, klik waggle pintu, beep microwave, hum kulkas
110 Hz), dicampur di bawah narasi ke `vo_proc.wav`.

Script formatnya `S01|teks` (pipa, bukan spasi) — `arena_align.py` split
pakai `|`. Hindari angka digit di `script.txt` (post_encode menolak token
digit) — tulis sebagai kata, mis. "tiga sampai empat derajat".
