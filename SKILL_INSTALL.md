# Instalasi skill 3D Engineering Video di Arena

Status: **terinstall di repo ini** pada 2026-12-29, dari upstream
`davidalfasunarna/3d-engineering-video-claude-skills`
(commit `8978568bee82b51a956087b24992b36214931e2e`, kit `1.1.0 (2026-11-23)`).

Catatan penting soal formatnya: Arena tidak punya menu Claude
**Customize > Skills > Upload a skill**. Jadi "install" di sini artinya file
`SKILL.md` dipasang di lokasi konvensional repo + kit-nya di-vendor, supaya
agent sesi mana pun di repo ini bisa menemukannya dan mengikutinya. Isi skill
dan kit-nya sendiri tidak diubah selain blok catatan adaptasi Arena di kepala
tiap `SKILL.md` (ditandai jelas: *Arena install notes*).

## Yang terpasang

| Lokasi | Isi |
|---|---|
| `skills/3d-engineering-video/SKILL.md` | Skill utama: workflow naskah → voice → word timing → scene Blender → render, 9:16 60–75 detik |
| `skills/reference-short-teardown/SKILL.md` | Bedah video referensi: pace, caption, kamera, beat structure (format saja yang ditiru, bukan konten) |
| `skills/higgsfield-blender-render/SKILL.md` | Render di GPU sewaan Higgsfield sampai file jadi, dengan aturan kredit yang ketat |
| `.claude/skills/<nama yang sama>/SKILL.md` | Mirror identik dari `skills/` untuk discovery gaya Claude Code |
| `kit/` | Kode kit v1.1.0 verbatim: scene builder, captions, audio tools, skrip box/sandbox/QA, `GUIDE.md`, demo scene |
| `docs/`, `examples/` | Runbook + production record 3 video contoh (septic system EN, kolam renang ID, mesin CR-V ID) |
| `dist/` | ZIP per skill siap upload ke Claude.ai (Customize > Skills) bila mau dipakai di Claude app |
| `README.upstream.md`, `LICENSE` | README upstream apa adanya + lisensi GPL-3.0-or-later |
| `local-runtime/` | Skrip reproduksi runtime lokal sandbox ini: generator stub X11/GL dan shim `ffprobe` |

## Cara pakai

Sebut skill-nya atau minta dengan kata biasa, misalnya:

- "Pakai skill `3d-engineering-video`, buat video 3D engineering dari naskah ini: …"
- "Buat video 3D engineering dari naskah ini: …" (naskah EN atau ID)
- (dengan video referensi terlampir) "Pelajari video ini, lalu buat versi Indonesianya."
- "Bedah video referensi ini pakai skill `reference-short-teardown`."

Urutan kerja skill utama: naskah (dengan fact-check) → **gate approval limit
kredit** → voice + timing kata → scene + preview CPU → render GPU → laporan +
arsip. Tidak ada kredit yang dipakai sebelum approval eksplisit.

## Runtime sandbox saat ini (sudah disiapkan & lolos self-test)

Sandbox Arena ini beda dari workspace Claude upstream, jadi runtime disiapkan
dengan adaptasi berikut (detail reproduksi di `local-runtime/`):

- Venv `~/.venvs/3dv` (Python 3.11 sistem): `bpy`, `pillow`, `numpy`, `fonttools`.
  **Deviasi dari upstream:** upstream memakai Python 3.13 + `bpy==5.3.0`. Di
  sandbox ini egress hanya ke GitHub/PyPI/npm dan asset GitHub Releases
  (`release-assets.githubusercontent.com`) serta apt tidak terjangkau, jadi
  tidak bisa mengambil Python 3.13 standalone. Yang terpasang `bpy 5.0.1`
  (wheel CPython 3.11). Demo/self-test kit lolos di versi ini; untuk produksi
  serius, samakan ke 5.3.0/CPython 3.13 di environment yang bisa mengaksesnya.
- `ffmpeg` 9.0.2 dari wheel `imageio-ffmpeg` (punya `libx264`, `aac`,
  `libmp3lame`) di-symlink ke `~/.venvs/3dv/bin/ffmpeg`.
- `ffprobe` tidak tersedia, diganti shim Python (`~/.venvs/3dv/bin/ffprobe`,
  salinan repo di `local-runtime/ffprobe-shim.py`) yang mengimplementasikan
  persis pola panggilan kit: `stream=color_space`, `nb_frames` (hitung frame
  via decode), `format=duration`, format `compact`, dan JSON
  `-show_streams/-show_format` untuk `ref_teardown.py`.
- Library sistem X11/GL (`libXrender`, `libXi`, `libxkbcommon`, `libGL`, dst.)
  tidak ada dan apt tidak terjangkau. Dibuat stub `.so` minimal bersoname
  benar di `~/.venvs/3dv/xstubs/` (generator: `local-runtime/make_xstubs.py`);
  `import bpy` berhasil setelah itu. Stub hanya mengembalikan 0 dan tidak
  pernah dipanggil di jalur render headless CPU.
- Font: `Baloo2.ttf` (untuk caption style `cards`) dan Inter Bold/SemiBold
  (di-instansiasi dari variable font google/fonts pakai `fonttools`) ditaruh
  di `kit/` dan di-ignore git.
- Symlink sesuai ekspektasi skill: `~/kit -> <repo>/kit`,
  `~/3dv-repo -> <repo>`, `~/.claude/skills -> <repo>/.claude/skills`.

Env yang perlu aktif untuk menjalankan kit/scene di sandbox ini:

```bash
export PATH=$HOME/.venvs/3dv/bin:$PATH
export LD_LIBRARY_PATH=$HOME/.venvs/3dv/xstubs
export PY=$HOME/.venvs/3dv/bin/python
```

Verifikasi 2026-12-29: `bash ~/kit/selftest.sh` → **`SELFTEST PASSED`**
(±430 detik; satu proses render mati lebih awal kena limit memori lalu
dilanjutkan otomatis sesuai desain selftest). Output demo
`tandon_air_id.mp4` + clean master: `COLOUR OK`, 12/12 frame teranalisis,
contact sheet diperiksa visual — teks caption ("Tandon", "rumah", "naik
lalu") dan scene tandon air tampil benar.

Belum terpasang (baru dibutuhkan belakangan): `faster-whisper` untuk ASR
lokal (di upstream ini jalan di sandbox Higgsfield), dan
`tesseract` + `scipy` + `pytesseract` untuk OCR caption di teardown.

## Blocker: Higgsfield belum terhubung (pipeline kredit belum bisa jalan)

Skill upstream dirancang untuk Claude app dengan **MCP connector Higgsfield**
(akun berbayar + credits). Tool yang diasumsikan ada:
`generate_audio` (voice ElevenLabs v4), `sandbox_exec` (audio processing +
ASR), `media_upload`, `gpu_list_gpus`, `gpu_rent`, `gpu_rental_stop`,
`estimate_audio_cost`, `transactions`.

Di sesi Arena ini connector yang aktif hanya Figma, Google Drive, dan
Supabase — Higgsfield **belum** terhubung. Konsekuensinya skill-nya sendiri
memerintahkan: berhenti sebelum langkah voice/render, katakan apa yang
kurang. Yang tetap bisa dikerjakan sekarang: pengerjaan naskah + fact-check +
rencana visual (langkah 1A), teardown referensi (dengan keterbatasan OCR di
atas), serta menulis scene dan preview sampai still CPU.

Untuk menjalankan pipeline penuh, salah satu dari:

1. Hubungkan Higgsfield sebagai MCP/connector di Arena (akun Higgsfield
   berbayar; setup: <https://higgsfield.ai/mcp>). Setelah terhubung,
   `higgsfield-blender-render` bisa dipakai apa adanya.
2. Atau putuskan adaptasi sadar: voice dari layanan lain (mis. voice Arena
   sendiri) + ASR lokal untuk `words.json`, dan render CPU lokal (lambat:
   ±2000 frame). Ini mengubah langkah 3 skill dan harus disetujui dulu —
   jangan diam-diam mengganti layanan.

Perkiraan biaya versi upstream (Nov 2026, dari README upstream): video
±70 detik tanpa rework ≈ 75–85 kredit GPU (L40S) + ±6 kredit per take voice;
set limit ±1,6× estimasi karena rework parsial itu normal.

## Keamanan

- `urls.sh` (URL upload sekali pakai), `.env`, key — sudah di-`.gitignore`,
  jangan pernah commit.
- Font hasil download/instansiasi lokal dan output render job (wav/mp4/frames)
  juga di-ignore; job produksi sebaiknya di luar repo (`~/jobs/videoNN`).

## Update dari upstream

1. Clone upstream terbaru, timpa `skills/ kit/ docs/ examples/ dist/`.
2. Pasang ulang blok *Arena install notes* di tiap `SKILL.md`, lalu mirror
   `skills/` → `.claude/skills/` (harus identik).
3. Bila `dist/*.zip` perlu dibangun ulang: `python3 dist/make_dist.py`.
4. Jalankan `bash ~/kit/selftest.sh` sampai `SELFTEST PASSED` sebelum dipakai.
