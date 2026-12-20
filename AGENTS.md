# AGENTS.md — panduan untuk agen AI di repo ini

## Skill yang terpasang

| Skill | Lokasi | Sumber | Commit | Dipasang |
|---|---|---|---|---|
| `creative-aldi-stickman-animation` | `.claude/skills/creative-aldi-stickman-animation/` | https://github.com/aldisansss/creative-aldi-stickman-animation | `9f9de33c990408090dd3972ced07b95a89e2dbc4` | 2026-12-20 |

Fungsi: membuat video animasi stickman 2D/3D **murni dari kode** (bukan AI image/video generator) yang
disinkronkan dengan narasi + transkrip per kata, lalu dirender jadi MP4.

## Cara memakai skill ini

1. Saat user minta membuat video animasi stickman, **baca dulu**
   `.claude/skills/creative-aldi-stickman-animation/SKILL.md` (instruksi utama, termasuk alur tanya-jawab
   ke user — interaksi memakai Bahasa Indonesia santai).
2. Sebelum menulis adegan pertama, wajib baca `docs/SCENE_API.md` dan `visual-rules/style-rules.md`.
3. Satu pintu perintah:

   ```bash
   python3 .claude/skills/creative-aldi-stickman-animation/scripts/sa.py <perintah> ...
   # contoh: sa.py check | sa.py selftest | sa.py new <proyek> --audio a.mp3 | sa.py make <proyek>
   ```

   `sa.py` otomatis memakai venv skill (`.venv`) bila ada.
4. Paket siap-unggah untuk Claude.ai ada di `packages/` (`.skill` = utama, `.zip` = cadangan).

## Status lingkungan (sandbox Arena, dicek 2026-12-20)

| Komponen | Status | Akibat |
|---|---|---|
| Skill tersalin ke repo | ✅ | bisa dibaca & dipakai sebagai instruksi + kode |
| Python 3.11 + venv skill (`playwright`, `pillow`, `numpy`) | ✅ | script `sa.py` jalan |
| three.js r170 di-vendor ke `engine/vendor/` | ✅ | backend 3D Three.js tersedia |
| FFmpeg / FFprobe | ❌ tidak ada (tanpa akses apt) | `encode`, `qc`, `align` berbasis audio gagal |
| Chromium Playwright | ❌ unduhan CDN diblokir | `render`, `stills`, `selftest` tidak bisa render frame |
| Blender ≥ 4.2 (Eevee) | ❌ / tidak disarankan | tidak ada GPU asli & RAM 3.8 GB |

Konsekuensi: **di sandbox ini skill belum bisa menghasilkan MP4** (butuh FFmpeg + Chromium).
Engine yang direkomendasikan bila render tersedia: Three.js → Lite3D → 2D.
Untuk instalasi lengkap di komputer user, jalankan installer resmi repo sumber:

```bash
git clone https://github.com/aldisansss/creative-aldi-stickman-animation
cd creative-aldi-stickman-animation && python install.py --yes
```

## Memperbarui skill

```bash
git clone --depth 1 https://github.com/aldisansss/creative-aldi-stickman-animation /tmp/src
rsync -a --delete /tmp/src/skills/creative-aldi-stickman-animation/ \
  .claude/skills/creative-aldi-stickman-animation/ \
  --exclude .venv --exclude node_modules --exclude __pycache__ --exclude projects
cd .claude/skills/creative-aldi-stickman-animation && npm install three --no-audit --no-fund
```

## Aturan lain

- Jangan meng-commit `.venv/`, `node_modules/`, atau hasil render (`projects/*/`) — sudah ada di `.gitignore`.
- Jangan menyebut sebuah mode render "berfungsi" sebelum self-test-nya lulus.
