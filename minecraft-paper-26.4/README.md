# PaperMC 26.4 Server

## Cara pakai
1. `bash setup.sh`
   - Jika Java belum ada, Java 25 (Temurin) dipasang otomatis lewat `.venv` (paket `jdk4py`).
   - Mengunduh `paper.jar` build terbaru 26.4 dari PaperMC dan memverifikasi SHA-256.
   - Kalau kamu sudah punya `paper.jar` (misalnya diunduh manual dari https://papermc.io/downloads/paper), letakkan di folder ini; setup akan melewatinya.
2. `./start.sh` — jalankan server pertama kali (membuat `eula.txt`).
3. Ubah `eula=false` menjadi `eula=true` di `eula.txt`, lalu jalankan `./start.sh` lagi.
4. Server di port `25565`.

## Akses dari internet (playit.gg)
- Download agent: https://playit.gg/download
- Dokumentasi: https://playit.gg/docs
- Jalankan agent playit, buat tunnel TCP ke `127.0.0.1:25565` (atau `localhost:25565`) di dashboard playit.

## Catatan
- `paper.jar`, `.venv/`, dan folder dunia tidak di-commit (lihat `.gitignore`).
