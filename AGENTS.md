# AGENTS.md — panduan untuk agen AI di repo ini

## Skill yang terpasang

| Skill | Lokasi | Sumber | Commit | Dipasang |
|---|---|---|---|---|
| `creative-aldi-stickman-animation` | `.claude/skills/creative-aldi-stickman-animation/` | https://github.com/aldisansss/creative-aldi-stickman-animation | `9f9de33c990408090dd3972ced07b95a89e2dbc4` | 2026-12-20 |

Fungsi: membuat video animasi stickman 2D/3D **murni dari kode** (bukan AI image/video generator) yang
disinkronkan dengan narasi + transkrip per kata, lalu dirender jadi MP4.

## Cara memakai skill ini

1. Saat user minta membuat video animasi stickman, **baca dulu**
   `.claude/skills/creative-aldi-stickman-animation/SKILL.md` (alur tanya-jawab ke user, Bahasa Indonesia santai).
2. Sebelum menulis adegan pertama, wajib baca `docs/SCENE_API.md` dan `visual-rules/style-rules.md`.
3. Jalankan semua perintah lewat pintasan (otomatis memuat env Chromium/FFmpeg sandbox):

   ```bash
   ./scripts/sa.sh check --test                      # cek lingkungan + uji render nyata
   ./scripts/sa.sh new <proyek> --audio a.mp3 --script naskah.txt --backend three --root stickman_projects
   ./scripts/sa.sh build <proyek>                    # storyboard.json → timeline.json
   ./scripts/sa.sh stills <proyek> 1,3,6 --res 720p  # cek komposisi sebelum render penuh
   ./scripts/sa.sh make <proyek> --res 720p --name judul
   ```

   Tanpa pintasan: `source ~/.local/share/sa-sandbox/env.sh` lalu panggil
   `python3 .claude/skills/creative-aldi-stickman-animation/scripts/sa.py …`.
4. Paket siap-unggah untuk Claude.ai ada di `packages/` (`.skill` = utama, `.zip` = cadangan).

## Status lingkungan (sandbox Arena, 2026-12-20) — SUDAH BISA RENDER

| Komponen | Status | Catatan |
|---|---|---|
| Skill tersalin ke repo | ✅ | commit sumber `9f9de33` |
| Python + venv skill (`playwright`, `pillow`, `numpy`) | ✅ | di dalam folder skill |
| three.js r170 (`engine/vendor/`) | ✅ | backend 3D **three** = default di sini |
| FFmpeg 9.x + FFprobe | ✅ | dari wheel PyPI `imageio-ffmpeg` + npm `@ffprobe-installer` ke `~/.local/bin` |
| Chromium headless + SwiftShader | ✅ | `@sparticuz/chromium` → `~/.local/share/sa-sandbox/chrome` (WebGL2 lolos) |
| Blender Eevee | ❌ | tidak ada GPU asli & RAM 3.8 GB → memang tidak disarankan |
| `sa.py selftest --three` | ✅ lulus | 2D, Lite3D, Three.js, audio, ekspor MP4, layer 40/40 |

Catatan penting: `~/.local`, `~/.cache`, dan `node_modules`/`.venv` **tidak ikut snapshot**.
Kalau tools hilang di sesi baru, jalankan `./scripts/sandbox-setup.sh` (idempotent, ±2 menit).

## Contoh hasil (video demo terverifikasi)

`stickman_projects/demo_sandbox/` — 4 adegan, 17.2 dtk, 720×1280 @30fps, narasi laki-laki:

| Adegan | Isi | Durasi |
|---|---|---|
| s01 | ruang tamu malam, Budi jalan ambil air | 0.0–4.2s |
| s02 | langkah berhenti, suara dari dapur (handheld + zoom) | 4.2–8.3s |
| s03 | panik "dag dig dug", lampu dinyalakan (close-up + shake) | 8.3–14.2s |
| s04 | reveal Momo si kucing, Budi tertawa | 14.2–17.2s |

Hasil: `stickman_projects/demo_sandbox/exports/momo_demo_720p_v2.mp4` (QC lolos, hanya warning `yuvj420p`).
Alur ini bisa dipakai sebagai cetakan untuk video berikutnya.

## Memperbarui skill

```bash
git clone --depth 1 https://github.com/aldisansss/creative-aldi-stickman-animation /tmp/src
rsync -a --delete /tmp/src/skills/creative-aldi-stickman-animation/ \
  .claude/skills/creative-aldi-stickman-animation/ \
  --exclude .venv --exclude node_modules --exclude __pycache__ --exclude projects
cd .claude/skills/creative-aldi-stickman-animation && npm install three --no-audit --no-fund
```

## Aturan lain

- Jangan meng-commit `.venv/`, `node_modules/`, atau frame render (`stickman_projects/*/render/`) — sudah di `.gitignore`.
  MP4 di `stickman_projects/*/exports/` justru ikut di-commit.
- Jangan menyebut sebuah mode render "berfungsi" sebelum self-test-nya lulus.
- Caption di video memakai `captions.json` dari skill; jam adegan mengikuti `words.json` (timing estimasi ±0.25 dtk
  bila tanpa transkrip per kata).
