# Arena-ai

Repo kerja agen Arena.

## Skill terpasang: Creative Aldi Stickman Animation

Bikin video animasi stickman 2D/3D dari kode, sinkron dengan narasi, output MP4.

- Lokasi: `.claude/skills/creative-aldi-stickman-animation/`
- Sumber: <https://github.com/aldisansss/creative-aldi-stickman-animation> (commit `9f9de33`)
- Paket siap-unggah (Claude.ai): `packages/creative-aldi-stickman-animation.skill` (+ `.zip`)
- Detail + status lingkungan: [`AGENTS.md`](AGENTS.md)

### Render sudah jalan di sandbox ini

```bash
./scripts/sandbox-setup.sh          # sekali per sesi (FFmpeg, FFprobe, Chromium)
./scripts/sa.sh check --test        # cek + uji render nyata
./scripts/sa.sh make stickman_projects/demo_sandbox --res 720p
```

### Video demo

`stickman_projects/demo_sandbox/exports/momo_demo_720p_v2.mp4` — 17.2 dtk, 720×1280 @30fps,
4 adegan (malam → langkah berhenti → panik + lampu → reveal Momo si kucing).

Di chat, cukup ketik **Mulai** (memakai Bahasa Indonesia).
