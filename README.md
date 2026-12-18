# 🎬 Obby Tersusah Demi 1 Hal — Animasi 3D Roblox R15 (100% Prosedural)

Animasi pendek vertikal **1080×1920, 30 FPS, ±65 detik** bergaya **Roblox R15** yang dibuat
**100% secara prosedural** — tanpa satu pun model/model .glb/tekstur yang diunduh.
Semua karakter, dunia, material, animasi, audio (dubbing + SFX + BGM), dan subtitle
dihasilkan oleh kode di repo ini.

> **Logline:** Budi menempuh obby paling sadis sedunia — lava, balok licin, dua palu raksasa,
> jembatan setipis lidi — demi sebuah peti emas bertuliskan *"HADIAH RAHASIA!"*.
> Isinya? **Cuma remote TV.** Dan ternyata itu milik Riko si Admin yang lagi rebahan di sofa.

---

## 📦 Daftar Deliverable

| Berkas | Isi |
|---|---|
| `scripts/generate_audio.py` | Naskah 7 adegan, TTS (Edge Neural → Piper → eSpeak), SFX + BGM prosedural, penyusun `build/timeline.json` & `build/subtitles.ass` |
| `scripts/build_blender_scene.py` | Pembangun seluruh scene 3D (karakter `RobloxCharacter`, dunia obby, 7 adegan animasi, kamera, pencahayaan, kompositor) → `build/budi_obby.blend` + 3 PNG uji |
| `scripts/render_final.py` | Runner render headless (Blender/`bpy`) → frame sequence → FFmpeg (encode + audio + burn subtitle) |
| `build/audio/` | Potongan VO per segmen (`vo_s01_0.wav` …), SFX (`sfx_slip/oof/switch/…`), BGM (`bgm_obby.wav`) |
| `build/timeline.json` | Sumber kebenaran waktu: `fps`, `totalFrames`, `scenes[].beats{}`, `segments[]`, `audio.sfxCues[]` |
| `build/subtitles.ass` | Subtitle bergaya karaoke (kata kunci kuning) yang dibakar ke video |
| `build/budi_obby.blend` | Scene Blender final (*Spacebar = play* di viewport) |
| `build/video_only.mp4` | Video hasil render tanpa audio |
| `out/budi-obby-remote.mp4` | **Video final** 1080×1920 @30fps + audio + subtitle (siap Shorts/TikTok/Reels) |
| `out/check-1-obby.png`, `check-2-chest.png`, `check-3-twist.png` | 3 still uji kualitas dari scene builder |

---

## 🎭 Struktur Cerita (7 Adegan, 1964 frame @30fps = 65.48 dtk)

| Adegan | Frame | Durasi | Isi |
|---|---|---|---|
| **S1 — Arena** | 4–281 | ~9.2 dtk | Orbit-zoom arena lava; Budi lompat `happy` sambil menunjuk peti emas. Teks neon *HADIAH RAHASIA!* |
| **S2 — Balok licin** | 281–498 | ~7.2 dtk | Lari ke 3 balok cyan; terpeleset miring 35°, satu kaki terangkat, tangan berputar (`panic`) — gaya balet dadakan. |
| **S3 — Dua palu raksasa** | 498–740 | ~8.1 dtk | Palu 1 dihindari dengan nunduk (squash), palu 2 dilompati tinggi (`determined`). |
| **S4 — Jembatan tipis** | 740–1040 | ~10 dtk | Close-up jalan super pelan di jembatan lebar 0.42; tangan merentang, goyang kiri-kanan, keringat bercucuran (`panic`). |
| **S5 — Peti emas** | 1040–1281 | ~8 dtk | Lompat dramatis ke finish; buka tutup peti → cahaya kuning menyilaukan (`happy`). |
| **S6 — Remote TV?** | 1281–1530 | ~8.3 dtk | Angkat Remote TV ke depan wajah (`derp`) → **KLIK** → lampu ruangan menyala 1800 W, lava berubah jadi karpet biru-krem, ruang tamu muncul. |
| **S7 — Twist** | 1530–1964 | ~14.5 dtk | Kamera pull-back & pan: Riko si Admin rebahan di sofa merah sambil melambai. Cut ke Budi beku 12 frame (`derp`) → jatuh kaku tengkurap rotasi X −90° (BOUNCE), mata `oof`, remote tetap di tangan. |

Beat penting tersimpan di `build/timeline.json` (dipakai bersama oleh builder scene dan penyusun audio):
`budi_jump 13 · budi_point 238 · slip 387 · ballet 423 · duck 652 · jump 685/1074 · whoosh 699 ·
open 1231 · switch 1393 · riko_wave 1581 · freeze 1836 · fall 1881 · oof 1898 · wobble 918 · sweat 829`.

---

## 🚀 Cara Pakai

### 0. Prasyarat

- **Python 3.10+**
- **Blender 3.6 LTS** atau **4.0 – 4.3+** (bisa juga `pip install bpy` — tanpa Blender GUI)
- **FFmpeg** di PATH, atau `pip install imageio-ffmpeg`
- Paket Python audio: `pip install edge-tts piper-tts onnxruntime numpy pillow`

> Script scene **kompatibel Blender 3.6 & 4.0–4.3+**: nama socket BSDF dideteksi otomatis
> (`Emission Color`/`Emission`, `Coat Weight`/`Clearcoat`, `Specular IOR Level`/`Specular`),
> engine dipilih `BLENDER_EEVEE_NEXT` bila ada (kalau tidak `BLENDER_EEVEE`),
> **tidak** memakai `scene.eevee.use_bloom` (dihapus di 4.2) melainkan **Compositor Glare (FOG_GLOW)**.

### 1. Buat audio, timeline & subtitle

```bash
python3 scripts/generate_audio.py
```

Menghasilkan `build/master_audio.wav`, `build/audio/*`, `build/timeline.json`, `build/subtitles.ass`.
- **Utama: Microsoft Edge TTS `id-ID-ArdiNeural`** (suara laki-laki Indonesia) — kecepatan & nada diubah
  **sedikit** per adegan lewat `STYLES` (`rate` %, `pitch` Hz): hook `+8%/+2Hz`, story `+5%/+0Hz`, action `+12%/+3Hz`,
  suspense `-2%/-2Hz`, shout `+14%/+5Hz`, admin `-3%/-3Hz`. Tanpa tag XML/SSML dalam teks.
  `out/budi-obby-remote.mp4` di repo ini **sudah memakai suara ini** (F0 ±144–154 Hz, `audio.voice = edge:id-ID-ArdiNeural`).
- Kalau jaringan Anda memblokir endpoint Microsoft (TLS reset — seperti sandbox build ini), jalankan
  **`.github/workflows/edge-tts.yml`** lewat tab Actions / `gh workflow run edge-tts.yml`: runner GitHub
  memanggil Edge TTS lalu meng-commit `build/audio/*`, `master_audio.wav`, `timeline.json`, `subtitles.ass`
  kembali ke branch. Setelah itu cukup encode ulang:
  `python3 scripts/render_final.py --skip-build --skip-audio --skip-render --only-encode --percent 40`.
  Dipakai otomatis bila `edge-tts` terpasang dan endpoint `speech.platform.bing.com` bisa di-TLS-handshake:
  ```bash
  pip install edge-tts
  python3 scripts/generate_audio.py --lock-timing     # VO Edge TTS, animasi tidak bergeser
  python3 scripts/render_final.py --skip-build --skip-audio --skip-render --only-encode --percent 40
  ```
  Cek kesehatan jaringan: `curl -sS -o /dev/null -w "%{http_code}\n" "https://speech.platform.bing.com/consumer/speech/synthesize/readaloud/voices/list?trustedclienttoken=6A5AA1D4EAFF4E9FB37E23D68491D6F4"`
  (harus `200`; kalau `000`/SSL error berarti endpoint diblokir jaringan — mis. di sandbox build ini, TCP
  tersambung tetapi TLS langsung di-reset).
- **Fallback offline** (seperti sandbox build ini): otomatis jatuh ke **Piper** (`id_ID-news_tts-medium`, suara sumber perempuan
  F0 ≈ 260 Hz) lalu **eSpeak**. Karena model Piper lokal bersuara perempuan, `synth_piper()` menurunkan pitch
  ±1 oktaf dengan **rubberband `formant=preserved`** (F0 hasil ±130–140 Hz → narator pria natural), lalu
  menambah rantai "rasa iklan Shorts": kompresi ringan + bass 110 Hz + presence 3 kHz + treble 6,5 kHz.
  Setel ulang di `MALE_VOICE` (`pitch_f0`, `formant`) dan `STYLES` (rate/pitch per gaya) di `scripts/generate_audio.py`.
  Paksa tanpa Edge: `python3 scripts/generate_audio.py --no-edge`.
- Idempoten: potongan VO disimpan di `build/audio/vo_cache/vo_sNN_i_pria_shorts_v2.wav`
  (nama ber-key versi suara — ganti `VOICE_CACHE_KEY` untuk memaksa regenerasi).
- `--lock-timing`: kunci frame adegan/beat ke `build/timeline.json` yang sudah ada (cocok dengan animasi 3D);
  VO yang lebih panjang dari slotnya di-tempo otomatis. Dipakai untuk mengganti suara tanpa menggeser animasi:
  ```bash
  python3 scripts/generate_audio.py --lock-timing
  python3 scripts/render_final.py --skip-build --skip-audio --skip-render --only-encode --percent 40
  ```

### 2. Bangun scene Blender

```bash
# Via Blender (GUI/CLI)
blender --background --python scripts/build_blender_scene.py

# Atau via modul bpy
python3 scripts/build_blender_scene.py           # build + 3 PNG uji (≈3–4 menit di CPU)
python3 scripts/build_blender_scene.py -- --no-checks   # build cepat (≈1 dtk), tanpa render uji
```

Hasil: `build/budi_obby.blend` (258 objek, 49 material) + `out/check-1-obby.png`,
`out/check-2-chest.png`, `out/check-3-twist.png`.

### 3. Lihat scene di viewport Blender (Spacebar = main)

1. Buka `build/budi_obby.blend` di Blender ≥ 3.6.
2. Pastikan editor 3D View dalam mode **Rendered** (ikon *Viewport Shading* → *Rendered*,
   atau `Z` → `Rendered`) agar EEVEE + Glare + Color Management AgX terlihat sama seperti hasil render.
3. Tekan **Spasi** → animasi langsung diputar dari frame 1 sampai 1964 (65 dtk).
4. Timeline ada di `Layout`/`Animation`; kamera aktif = `MainCamera` (32 mm, TRACK_TO `CamTarget`).

> Catatan: beberapa adegan memakai **cut kamera** (interpolasi CONSTANT) di frame tertentu —
> itu memang disengaja, bukan glitch. Di viewport, loncatan kamera di titik cut adalah normal.

### 4. Render video final

```bash
python3 scripts/render_final.py            # build → render → merge (butuh Blender/`bpy` + FFmpeg)
```

Opsi penting:

| Opsi | Arti |
|---|---|
| `--skip-build` | Pakai `build/budi_obby.blend` yang sudah ada |
| `--skip-audio` | Jangan jalankan ulang `generate_audio.py` |
| `--skip-render` | Pakai frame yang sudah ada di `build/frames/` |
| `--only-encode` | Lewati build & render, langsung encode + merge audio + subtitle |
| `--samples N` | `taa_render_samples` EEVEE (default 32 = kualitas penuh) |
| `--percent N` | Persentase resolusi (mis. `50` untuk uji cepat); encoder otomatis upscale lanczos ke 1080×1920 |
| `--start A --end B` | Render sebagian rentang frame saja (resume-friendly: frame yang sudah ada dilewati) |
| `--fast` | Mode hemat untuk mesin tanpa GPU (matikan SSR/AO/soft shadow, persistent data) |
| `--jobs N` | Beberapa proses render paralel |
| `--chunk N` | Render per blok N frame (default 150) dengan `render(animation=True)` |

Alur internal: `build/frames/frame_%04d.png` → `build/video_only.mp4` (H.264 CRF 17, tanpa audio)
→ tempel `build/master_audio.wav` (AAC 192k) + burn `build/subtitles.ass` → **`out/budi-obby-remote.mp4`**.

Kalau `blender`/`bpy` tidak ada, `render_final.py` memberi pesan jelas cara memasangnya
(`BLENDER_BIN=/path/ke/blender`, atau `pip install bpy`).

---

## 🎨 Teknis yang Perlu Diketahui

### Karakter `RobloxCharacter` (Empty pivot)
- Hierarki: `root → pelvis → torso → neck → head`, `torso → shoulder_L/R → upper_arm → elbow → lower_arm`,
  `pelvis → hip_L/R → upper_leg → knee → lower_leg`.
- Kepala silinder bevel besar; semua part balok memakai **BEVEL `width=0.045, segments=3`**.
- Material plastik Roblox: `Roughness=0.32, Coat=0.35, Specular=0.55`.
- **Wajah**: mesh tipis di muka — 2 mata hitam glossy + catchlight, 2 alis, dan **5 ekspresi**
  yang di-switch lewat skala `(0,0,0)`/`(1,1,1)` dengan keyframe **CONSTANT**:
  `happy`, `panic`, `determined`, `derp`, `oof` (mata X X + mulut terbuka), plus 2 tetes keringat biru.
- **Budi**: kulit `#FACC15`, torso `#2563EB`, kaki `#22C55E`.
- **Riko (Admin)**: kulit `#FDE68A`, torso/lengan `#18181B` + dasi merah, kaki `#27272A`,
  mahkota emas, kacamata hitam dengan lensa merah ber-emission.

### Animasi
- Helper `set_key(obj, data_path, frame, value, interp)` dengan easing `BEZIER` / `BACK` / `BOUNCE`.
- `anim_idle`, `anim_run(speed)`, `anim_blink` (tiap ~80 frame), `anim_squash_stretch(frame, amount, duration)`.

### Dunia (memanjang ke +Y)
- `LavaFloor` (140×140) memakai satu material **dua-mode** via *Mix Shader*:
  mode 0 = **lava neon** (Noise → ColorRamp → Emission, oranye pekat),
  mode 1 = **karpet** biru-krem (Checker, Roughness ≈ 0.92). Pergantian mulus terjadi tepat di beat `switch` (frame 1393).
- Platform start (Y=0) → balok licin cyan (Y=4.55 / 6.0 / 7.45) → 2 palu ayun raksasa (Y=12 & 15,
  gantry cantilever) → jembatan tipis kuning (Y=18.5 / 20.0 / 21.5, lebar 0.42) →
  finish Y=25.3: pedestal + peti emas berengsel (+ PointLight) + papan neon 3D dua-sisi
  `"HADIAH RAHASIA!"` + Remote TV 3D → ruang tamu **Y=28** (sofa merah, meja + popcorn & cangkir,
  TV kotak, jendela, lukisan) yang `hide_render` selama S1–S5 lalu muncul di S6–S7.
- **Pencahayaan**: S1–S5 world `#0D071E`, key hangat (SUN), fill dingin (AREA), rim, glow lava (POINT).
  S6–S7 lampu ruangan AREA di langit-langit dinyalakan 0 → **1800 W** (dikompensasi keyframe *exposure* 0 → −1.75).
- **Kamera** `MainCamera` lensa 32 mm + *Track To* ke Empty `CamTarget`; interpolasi **CONSTANT** untuk cut,
  **BEZIER** untuk gerak halus.
- **Color Management**: `AgX` (fallback `Filmic`) + look `AgX - Medium High Contrast` dalam try/except.
- **Glare** di compositor: `FOG_GLOW`, threshold 1.2, mix 0.0, size 7 — pengganti bloom lama.

### Audio (`scripts/generate_audio.py`)
- 18 segmen VO untuk 7 adegan, naskah bahasa Indonesia santai-gaya konten pendek.
- 3 mesin TTS berlapis: `edge-tts` (`id-ID-ArdiNeural`) → `piper` lokal (`id_ID-news_tts-medium`) → `espeak`.
- SFX prosedural (whoosh, slip, oof, sparkle, switch, twist) + BGM obby ringan; semua di-mix dengan
  sidechain ducking dan normalisasi ke −1 dBFS lalu di-*loudnorm* saat encode.
- Subtitle `.ass` dibangkitkan dari `timeline.json` dengan penekanan kata kunci kuning.

---

## 🧪 Verifikasi Cepat

```bash
# 1) audio + waktu
python3 scripts/generate_audio.py && python3 -c "import json;t=json.load(open('build/timeline.json'));print(t['totalFrames'],'frame',t['totalSeconds'],'dtk')"

# 2) scene (tanpa render uji)
python3 scripts/build_blender_scene.py -- --no-checks

# 3) encode cepat tanpa render (pakai frame yang sudah ada)
python3 scripts/render_final.py --skip-build --skip-audio --skip-render --only-encode
```

---

## ⚠️ Catatan Performa

- Render EEVEE 1080×1920 @32spp di **CPU murni** (tanpa GPU) memakan **±43 dtk/frame** →
  untuk 1964 frame itu ±23 jam. Di GPU konsumen biasa (RTX/Apple Silicon) hanya **±1–3 dtk/frame**.
- Untuk mesin tanpa GPU, `render_final.py --fast --percent 40 --samples 2` mempercepat jauh
  (±1.8 dtk/frame) dengan kualitas masih baik setelah upscale lanczos 1080×1920.
- Render bersifat **resume-friendly**: hentikan kapan pun (`Ctrl+C`), jalankan ulang, frame yang sudah ada dilewati.
- `--chunk N` menjalankan satu proses Blender per blok N frame sehingga memori OSMesa/EEVEE dibebaskan tiap blok (wajib untuk mesin RAM ≤ 4 GB).
- `out/budi-obby-remote.mp4` di repo ini dirender di sandbox 2 vCPU / 3 GB RAM tanpa GPU memakai
  `--percent 40 --samples 2 --fast` (1964 frame ≈ 55 menit), lalu di-upscale lanczos ke 1080×1920 saat encode.
  Di mesin ber-GPU, jalankan tanpa `--fast`/`--percent` untuk 1080×1920 32 spp asli.
- Semua angka waktu di atas diukur pada 2 vCPU + 3 GB RAM dengan EEVEE Next via OSMesa/llvmpipe.

---

## 🗂️ Struktur Repo

```
scripts/
  generate_audio.py          # naskah + TTS + SFX/BGM + timeline + subtitle
  build_blender_scene.py     # seluruh scene 3D prosedural (≈2150 baris)
  render_final.py            # render headless + encode + merge
build/
  audio/ vo_*.wav sfx_*.wav bgm_obby.wav
  frames/ frame_0000.png …   (diabaikan Git)
  budi_obby.blend
  timeline.json  subtitles.ass  master_audio.wav  video_only.mp4
out/
  budi-obby-remote.mp4       # ⬅ HASIL AKHIR
  check-1-obby.png  check-2-chest.png  check-3-twist.png
```

## 📝 Lisensi & Atribusi
- Seluruh kode, naskah, dan aset di repo ini dibuat 100% prosedural (tanpa aset pihak ketiga).
- Font bawaan Blender (`Bfont`) untuk teks neon; font subtitle memakai DejaVu/Arial (fallback fontconfig).
- Model suara Piper `id_ID-news_tts-medium` hanya dipakai sebagai fallback TTS lokal saat offline.


---

# 🎬 PROYEK 2 — "HANTU SEKOLAH JAM 12 MALAM" (Roblox Short, 90 dtk)

Video vertikal **1080×1920, 30 fps, 90 dtk (2700 frame)**, horor-komedi twist, 10 avatar Roblox
(`C01_Raka` … `C10_Bibi`) + properti `Teddy_Prop`, `C10_Teddy`, `C05_Sunglasses`, material `EyeGlow`,
set halaman/gerbang sekolah + lorong 10×30 m dengan 6 pintu dan `LIGHT_Lorong` (0,15,3) 800 W biru dingin.

| Berkas | Isi |
|---|---|
| `roblox_story.py` | Animasi utama (VERBATIM sesuai spesifikasi Bagian G — jangan diubah tanpa izin) |
| `build_set.py` | Pembangun SET low-poly, idempotent, bloom adaptif (EEVEE 3.6–4.1 / Compositor Glare 4.2+) |
| `build_characters.py` | 10 avatar prosedural (Empty root + child mesh, rotasi 0 = hadap +Y) sesuai foto & tabel C |
| `check_chars.py` | Laporan `[OK]` / `[MASALAH]` karakter + properti + `EyeGlow` + `LIGHT_Lorong` (tidak mengubah scene) |
| `render_hantu_mp4.py` | Renderer 2D prosedural (Pillow+numpy) → MP4, memakai timeline/kamera/dialog `roblox_story.py` |
| `generate_audio_hantu.py` | BGM + SFX prosedural (numpy) → `build/hantu_audio.wav` |
| `generate_voices_hantu.py` | Dubbing 22 dialog dengan **Edge TTS** per gaya suara karakter (butuh internet; dijalankan via `.github/workflows/hantu-voices.yml`) |
| `out/hantu-sekolah-jam-12-malam.mp4` | **VIDEO FINAL (2D)** 90 dtk, 1080×1920, 30 fps, subtitle 22 dialog, dubbing, BGM, SFX |
| `hantu/kit.py` | Kit mesh & material PBR prosedural Blender (box/cyl/sph/capsule/ribbon, bevel, keyframe, lampu) — kompatibel Blender 3.6–5.x |
| `hantu/characters.py` | 10 avatar R15 3D prosedural sesuai foto (775+ objek), `PAL` warna & aksesori per karakter, `Teddy_Prop`, `C10_Teddy`, `C05_Sunglasses` |
| `hantu/anim.py` | Timeline animasi 3D (aturan gerak `roblox_story.py`), kamera per-shot, lampu berkedip, `EyeGlow` |
| `hantu/build_hantu.py` | Pembangun scene 3D penuh: set halaman/gerbang/lorong, 10 karakter, animasi, 28 kamera + marker, lampu sinematik, render EEVEE + AgX + compositor Glare |
| `hantu_build.py` | Entry point Blender: build → `build/hantu/hantu-sekolah.blend` → validasi → 6 frame uji `build/hantu/checks/check_*.png` |
| `hantu_render.py` | Render satu blok frame dari `.blend` (env `HANTU_BLEND/START/END/RES/SAMPLES/OUT`) |
| `hantu_overlay.py` | Tempel overlay teks (hook, subtitle 22 dialog, "PART 2?", watermark) ke frame hasil render 3D (Pillow) |
| `out/hantu-sekolah-jam-12-malam-3d.mp4` | **VIDEO FINAL (3D Blender)** 90 dtk, 1080×1920, 30 fps, dubbing + BGM + SFX (dibuat `.github/workflows/hantu-blender.yml`) |

## Cara render

```bash
# 1) (opsional) dubbing Edge TTS — butuh internet, atau jalankan workflow "Hantu Sekolah - dubbing Edge TTS"
pip install edge-tts numpy imageio-ffmpeg
python3 generate_voices_hantu.py            # -> build/hantu_voices/vo_XX.{mp3,wav} + mix ke build/hantu_audio.wav
python3 generate_voices_hantu.py --mix-only # mix ulang VO yang sudah ada ke BGM+SFX

# 2) BGM+SFX saja (tanpa dubbing)
python3 generate_audio_hantu.py             # -> build/hantu_audio.wav (90 dtk, 48 kHz stereo)

# 3) render video (2700 frame, ±4–5 menit di CPU 2 core)
python3 render_hantu_mp4.py --test 3        # 6 PNG uji -> out/hantu_check_*.png
python3 render_hantu_mp4.py                 # -> out/hantu-sekolah-jam-12-malam.mp4 (otomatis pakai hantu_audio.wav)

# 4) versi 3D Blender (butuh Blender 3.6 / 4.x / 5.x + ffmpeg + xvfb + Pillow)
xvfb-run -a blender --background --factory-startup --python-exit-code 1 --python hantu_build.py
# -> build/hantu/hantu-sekolah.blend + 6 frame uji build/hantu/checks/check_*.png
xvfb-run -a blender --background build/hantu/hantu-sekolah.blend --python hantu_render.py   # 2700 PNG -> build/hantu/frames/
python3 hantu_overlay.py --in build/hantu/frames --out build/hantu/frames_txt             # tempel teks overlay
# Di CI: push commit dengan pesan berisi [render3d] (atau Actions -> workflow_dispatch dengan render=1)
#   -> job scene (build .blend) -> job render (30 part x 90 frame paralel)
#   -> job finish (decode PNG, overlay teks, gabung + audio) -> out/hantu-sekolah-jam-12-malam-3d.mp4
```

