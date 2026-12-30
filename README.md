# Arena-ai

## Skills terpasang

### 3D by Geng Iki (`3d-by-geng-iki`)
Skill untuk membuat gambar & video pendek 9:16 dengan karakter 3D toon (Remotion + Three.js), pakaian menyesuaikan adegan (sekolah, rumah, olahraga, mengaji, pesta, tidur, dll.).

- Lokasi: `.claude/skills/3d-by-geng-iki/` (juga disalin ke `~/.claude/skills/3d-by-geng-iki/`)
- Panduan lengkap: `.claude/skills/3d-by-geng-iki/SKILL.md` (bahasa Rusia; ikuti aturan di dalamnya)
- Template proyek: `.claude/skills/3d-by-geng-iki/template/`

#### Cara pakai di sandbox Arena
Unduhan Chrome dari `remotion.media` diblokir di sandbox ini, jadi ada helper yang memakai Chromium dari npm (`@sparticuz/chromium`):

```bash
cd .claude/skills/3d-by-geng-iki
# render 1 gambar (still)
bash render-sandbox.sh still src/kelas.jsx Kelas out.png --gl=swangle --timeout=240000
# render video
bash render-sandbox.sh render src/gerak.jsx JalanGerak video.mp4 --gl=swangle --concurrency=1 --timeout=240000
```

Helper otomatis: install `@sparticuz/chromium` + library NSS, `npm install` template, lalu jalankan `npx remotion ... --browser-executable=...`.
Cache browser & library ada di `/tmp/arena-chromium-setup` dan `/tmp/arena-chromium-libs`.

Contoh hasil render terverifikasi ada di `.claude/skills/3d-by-geng-iki/preview/` (`Kelas.png`, `Jalan.png`).
