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

Penting: home sandbox Arena ke-reset antar-turn — venv, stub, dan font di
luar repo ikut hilang. Di awal sesi baru jalankan
`bash local-runtime/setup_runtime.sh` (±1 menit, idempoten) untuk membangun
ulang semuanya, lalu export ketiga variabel env di atas.

Verifikasi 2026-12-29: `bash ~/kit/selftest.sh` → **`SELFTEST PASSED`**
(±430 detik; satu proses render mati lebih awal kena limit memori lalu
dilanjutkan otomatis sesuai desain selftest). Output demo
`tandon_air_id.mp4` + clean master: `COLOUR OK`, 12/12 frame teranalisis,
contact sheet diperiksa visual — teks caption ("Tandon", "rumah", "naik
lalu") dan scene tandon air tampil benar.

ASR lokal (`faster-whisper`) **tidak** dipasang: bobot modelnya tidak
terjangkau dari sandbox (lihat bagian adaptasi di bawah). Penggantinya
`local-runtime/arena_align.py` (timing dari pause + suku kata). Belum
terpasang juga: `tesseract` + `scipy` + `pytesseract` untuk OCR caption
di teardown (butuh binary eksternal).

## Higgsfield tidak tersedia di Arena — jalur adaptasi lokal

Status pengecekan (2026-12-29): `list_connector_tools("higgsfield")` →
**unsupported**. Arena memang tidak menawarkan connector Higgsfield, jadi
tidak ada yang bisa dihubungkan dari sesi ini (dan tidak perlu token atau
password apa pun). Skill upstream mensyaratkan berhenti sebelum langkah
kredit bila tool Higgsfield tidak ada; pengguna memilih jalur adaptasi
lokal Arena pada tanggal yang sama. Jalur ini mengganti §3 skill utama:

1. **Voice**: voice Arena sendiri (`add_voice` untuk audisi/pilih suara →
   `generate_speech`), **satu klip per baris naskah** (S01, S02, …) supaya
   batas kalimat diketahui persis dari durasi tiap klip.
2. **Gabung + proses lokal**: klip digabung dengan jeda ≥0,3 dtk →
   `kit/audio/vo_prep.py` lokal (ffmpeg) → `vo_proc.wav`.
3. **Timing kata tanpa ASR**: `local-runtime/arena_align.py` →
   `asr_proc.json` → `kit/audio/align.py` (tidak diubah) → `words.json`.
   Aligner lokal menempatkan tiap baris pada run suaranya dan membagi kata
   per suku kata; `align.py` lalu men-snap batas kalimat ke pause nyata.
   Akurasi: level kalimat akurat (terjangkar pause), level kata dalam
   kalimat adalah estimasi suku kata (±0,1–0,3 dtk pada kalimat panjang) —
   laporkan ini apa adanya. Terverifikasi pada audio uji 2026-12-29: batas
   3 kalimat tepat pada run suaranya, tidak ada kata yang melewati pause.
4. **Scene/preview**: CPU lokal seperti sebelumnya (langkah §4 skill).
   Render final GPU **tidak** ada di jalur ini; render CPU penuh
   1080×1920×30fps akan sangat lambat, jadi perlakukan preview/still
   sebagai gerbang review — render final tetap butuh Claude + Higgsfield
   atau mesin GPU lain.

Kenapa bukan faster-whisper asli? Bobot modelnya dicoba dari semua jalur
yang terjangkau sandbox dan semuanya buntu (egress hanya ke
github.com/codeload/api.github.com/npm/PyPI): huggingface.co, CDN-LFS-nya,
hf-mirror.com, modelscope.cn, distfiles MacPorts, SourceForge — semuanya
diblokir proxy. Di GitHub, semua salinan `ggml-*.bin` yang ditemukan
(termasuk small/base/q5_1/q8_0/tiny) ternyata Git LFS pointer 134 byte;
host objek LFS (`media.githubusercontent.com`) juga diblokir, dan tarball
codeload berisi pointer yang sama. npm/PyPI tidak membundel bobot.
SHA-256 resmi (dari indeks publik): ggml-small.bin `1be3a9b2…`,
ggml-base.bin `60ed5bc3…` — bila pengguna menyediakan file modelnya
(upload), ASR asli bisa menggantikan `arena_align.py` tanpa mengubah
`align.py`.

Jalur alternatif tetap terbuka kapan pun: jalankan skill ini di Claude app
(ZIP dari `dist/` + connector Higgsfield di higgsfield.ai/mcp, akun
berbayar) untuk pipeline persis seperti desain upstream. Perkiraan biaya
upstream (Nov 2026): video ±70 dtk tanpa rework ≈ 75–85 kredit GPU (L40S)
+ ±6 kredit per take voice; set limit ±1,6× estimasi.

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
