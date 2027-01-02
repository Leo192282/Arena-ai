# Nanti Tenggelam — video 3D vertikal (Town Story Engine)

Cerita: **"Di kota ini, setiap kali kamu bilang nanti, kamu tenggelam selangkah."**
Rafi si tukang menunda tenggelam sedikit-sedikit; aturan keduanya: bilang **sekarang** membuatnya muncul lagi — dan loophole itulah yang menyelamatkan ibunya di klimaks.

- Format: vertikal 9:16, 24 fps, durasi ±1:49 (narasi Bahasa Indonesia)
- Suara: narrator laki-laki Indonesia (AI, dipilih user dari audisi) — **bukan** suara asli/clone pejabat mana pun
- Musik: bed instrumental otomatis dari engine (tanpa vokal) + efek suara panggung (langkah kaki, whoosh, thud, boing, sparkle, ding) dari library SFX engine

## Cara dibuat (skill: town-story-engine)

Skill aslinya dari `CocajolaOffical/town-story-engine` (`.claude/skills/make-town-video` + `town-story-scripts` + `bounce/STORY_PIPELINE.md`).
File ZIP di Google Drive user terlalu besar untuk ditarik lewat connector (129 MB > batas 100 MB), jadi repo yang sama diambil dari GitHub.

Alur yang dipakai (sesuai skill):
1. Script ditulis mengikuti beat-map skill (hook di detik pertama, loophole di-planting awal, orang tersayang dalam bahaya, reveal ±75%, klimaks pakai loophole, callback penutup) — `script.txt`
2. Staging per beat di `plan.json` (set, posisi, verb sink/pop/run/face, shot eksplisit, SFX per kata)
3. `make_video.py check nanti_tenggelam` → **0 problem** (hook motion, tidak ada BACK/BLOCK/INSIDE/EDGE/TINY/CLIP, shot ≤3 dtk)
4. Preview segmen kunci dirender dan diperiksa dari contact sheet, framing diperbaiki
5. Narasi dibuat per kalimat dengan gap antar-kalimat dinormalisasi 0,32 dtk, timing kata diturunkan dari audio aslinya (`timings.json` di folder kerja engine)
6. Render final via `story_render.py` (grade vivid, caption satu kata, foley+SFX+musik di-mix engine)

### Adaptasi khusus sandbox ini (dijelaskan terbuka)
- **Renderer:** Blender asli tidak bisa jalan di sandbox (library sistem X11/GL tidak ada dan apt tidak punya akses internet). Dipakai fork tiga.js dari engine yang sama (`castedev-oss/town-story-engine-threejs`) yang menggambar bake yang sama di Chrome headless + SwiftShader. Untuk software-GL, AO/bloom/DOF dimatikan dan shadow diperkecil — perbedaan visualnya kecil.
- **Browser:** Chromium dari npm `@sparticuz/chromium` (+ library NSS/SwiftShader bawaannya).
- **Suara:** edge-tts/Kokoro tidak terjangkau di sandbox (host Microsoft terblokir; Kokoro hanya Inggris), jadi narasi memakai voice tool platform Arena (voice yang dipilih user).
- **Resolusi:** frame digambar 540×960 (kualitas preview engine) lalu di-upscale ke 1080×1920 saat encode akhir karena CPU sandbox 2-core.

## Isi folder ini
- `script.txt` — naskah narasi persis seperti yang diucapkan
- `plan.json` — staging per beat (set, posisi aktor, aksi per kata, shot, SFX)
- `audio/chunk_a..d.mp3` — audio narasi per bagian (voice terpilih)
- `nanti_tenggelam.mp4` — video jadi (setelah render selesai)
