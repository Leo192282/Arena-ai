# Laporan Instalasi — Skill "Creative Aldi Stickman Animation"

Sumber: <https://github.com/aldisansss/creative-aldi-stickman-animation> · Arahan yang diikuti: `INSTALL_FOR_AI.md`
Tanggal: 2026-12-22 · Lingkungan: sandbox Arena (Linux x86_64, Python 3.11.2, Node v22.22.3, 2 core, RAM 3.8 GB, tanpa GPU)
Status: **INSTAL LENGKAP — self-test LULUS** (lihat catatan sumber di bawah)

## 1. Hasil verifikasi (bukti nyata, bukan asumsi)

`sa.py check --test` pada environment bersih (hanya `PATH=/…/tools/bin`, seperti diatur `.claude/settings.json`):

```json
"missing": [],
"verified": { "2d": true, "lite3d": true, "three": true, "camera_motion": true,
              "export_mp4": true, "audio_sync": true, "errors": [] },
"qc": { "ok": true, "issues": [ { "level": "WARN", "msg": "pix_fmt yuvj420p" } ] },
"backend3d": "three",
"recommended": "3D Three.js (default)",
"blender": { "ok": false, "reason": "Blender tidak ditemukan" },
"hardware": { "gpus": [], "ram_gb": 3.8, "hardware_ok": false }
```

`tests/selftest.py --three` (mode penuh, project di `selftest/`):

| Uji | Hasil |
|---|---|
| Engine 2D · Lite3D · Three.js | ✅ lulus |
| Gerak kamera (shot A→B) | ✅ lulus |
| Rasio 16:9 · 1:1 · 9:16 | ✅ lulus |
| Ekspor MP4 + sinkron audio | ✅ lulus |
| QC otomatis | ✅ `ok: true` (1 WARN: `pix_fmt yuvj420p`) |
| Layer / oklusi — 8 kasus × 2 backend | ✅ 8/8 Lite3D, 8/8 Three.js |
| Layer fuzz (raycast) | ✅ 40/40 Lite3D, 40/40 Three.js · selisih render 0,0 % |
| Ketajaman close-up (6 kasus) | ✅ tepi ≤ 2 px @1080p |
| Gait (telapak di tanah / slip) | ✅ lulus |
| Kecepatan render | ✅ 0,165 dtk/frame (Lite3D) · 1,544 dtk/frame (Three.js) |

Video bukti: `demo/stickman-selftest-v1.mp4` — 720×1280 (9:16), h264, 30 fps, AAC 48 kHz, 3,03 dtk, 2656 kbps
(duration/stream dibaca dengan `ffprobe -print_format json -show_format -show_streams`, jalur yang sama dipakai QC skill).

## 2. Lokasi

| Item | Lokasi |
|---|---|
| Skill (scope **project**) | `.claude/skills/creative-aldi-stickman-animation/` |
| venv + paket PyPI | `.claude/skills/creative-aldi-stickman-animation/.venv/` — `playwright 1.66.1`, `pillow 13.0.0`, `numpy 2.4.6`, `imageio-ffmpeg 0.8.2` |
| three.js (registry npm resmi) | `.claude/skills/creative-aldi-stickman-animation/engine/vendor/three.module.js` (1,31 MB) |
| Alat render (di-`.gitignore`) | `tools/bin/ffmpeg`, `tools/bin/ffprobe`, `tools/bin/chromium` + `tools/chromium/` |
| Env untuk Claude Code | `.claude/settings.json` (menyetel `PATH` + `CHROME_PATH`) |
| Paket Claude.ai | `skill-paket/creative-aldi-stickman-animation.skill` (0,55 MB, 72 file, sudah berisi three.js) + `.zip` cadangan |
| Repo clone (installer) | `creative-aldi-stickman-animation/` (di-`.gitignore`, punya `.git` sendiri) |
| Skrip | `setup-stickman.sh` (instal di komputer normal) · `setup-sandbox-tools.sh` (instal alat di sandbox terbatas) |

## 3. Keputusan engine 3D

`install.py --plan`: *"Blender tidak disarankan: komputer kurang mumpuni (tidak ada GPU asli … ; RAM 3.8 GB < 8 GB) → Three.js"*.
`--blender` tidak dipakai. Uji render Blender `[5b]`: `Blender tidak ditemukan`.
Urutan sesuai arahan: **Blender Eevee (tidak layak) → Three.js ✅ terpasang & lulus uji → Lite3D (fallback, juga lulus)**.

## 4. Catatan sumber (penting)

Sandbox ini hanya mengizinkan `github.com`, `codeload.github.com`, `api.github.com`, `registry.npmjs.org`, `pypi.org`,
`files.pythonhosted.org`. Yang diblokir (diverifikasi): `deb.debian.org` (HTTP+HTTPS → `apt` gagal, `Package 'ffmpeg' has no
installation candidate`), `cdn.playwright.dev`, `playwright.azureedge.net`, `storage.googleapis.com`,
`release-assets.githubusercontent.com`, `raw.githubusercontent.com`.

Karena itu, dari yang seharusnya resmi, dua hal memakai jalur alternatif:

| Alat | Sumber yang dipakai | Catatan |
|---|---|---|
| FFmpeg | `ffmpeg` n9.0.2 statis dari paket PyPI **imageio-ffmpeg** (resmi PyPI); **ffprobe n7.1 dikompilasi dari source resmi FFmpeg** (`github.com/FFmpeg/FFmpeg`, tag `n7.1`, `./configure --disable-ffmpeg --disable-x86asm …` + `make ffprobe`) | sumber proyeknya resmi; build lokal, bukan paket OS |
| Chromium | build **158.0.8127.0** dari paket npm `@sparticuz/chromium` (registry npm resmi) — **build pihak ketiga untuk AWS Lambda**, bukan rilis resmi Playwright/Google | dipakai atas persetujuan user (2026-12-22). Dipanggil lewat mekanisme resmi skill: `CHROME_PATH` / `shutil.which("chromium")` → pembungkus `tools/bin/chromium` yang menyetel `LD_LIBRARY_PATH` ke pustaka yang dibundel (libnss3, libnspr4, libgbm/swiftshader) |

**Sewaktu-waktu bisa dikembalikan ke jalur resmi** (di komputer yang host-nya tidak diblokir):

```bash
python -m playwright install chromium      # Playwright resmi → hapus tools/chromium & tools/bin/chromium
# FFmpeg resmi: winget install --id Gyan.FFmpeg -e | brew install ffmpeg | sudo apt install ffmpeg
```

## 5. Cara pakai

**Claude Code / agent di repo ini** — skill sudah aktif (scope project): ketik **Mulai**.
Skill akan menanyakan materi: suara narasi + transkrip JSON (langsung bikin video) / topik (ditulis naskahnya) / belum ada (diberi 5 ide).
Satu pintu perintah:

```bash
python3 .claude/skills/creative-aldi-stickman-animation/scripts/sa.py check --test
python3 .claude/skills/creative-aldi-stickman-animation/scripts/sa.py new <folder-project>
```

**Claude.ai chat** — pakai `skill-paket/creative-aldi-stickman-animation.skill`: lampirkan di chat → **Save plugin**;
bila tombol tidak muncul: **Customize → Skills → + → Create skill → Upload a skill** (cadangan: `.zip`, isi identik).
Aktifkan **Code execution and file creation**. Chat baru → ketik **Mulai**. Di permukaan itu skill memakai **Lite3D**
(tanpa instal software tambahan). Hapus/nonaktifkan versi lama bila pernah memasang.

## 6. Keterbatasan yang tersisa

- **Blender Eevee (mode semi-realistis)** tidak bisa dipakai & tidak terverifikasi di sandbox ini (tanpa GPU, RAM 3.8 GB).
- WARN QC `pix_fmt yuvj420p` — kosmetik; bisa dihilangkan dengan `-vf format=yuv420p` saat encode bila perlu.
- Render di sini software-rendering: Three.js 1,544 dtk/frame, jadi video panjang (mis. 60 dtk @30fps ≈ 1800 frame ≈ 46 menit).
  Lite3D 0,165 dtk/frame jauh lebih cepat untuk sandbox.
- `tools/` sengaja di-`.gitignore` (≈400 MB binari). Sandbox baru dari branch ini: jalankan `bash setup-sandbox-tools.sh` untuk
  memasang alatnya lagi.
