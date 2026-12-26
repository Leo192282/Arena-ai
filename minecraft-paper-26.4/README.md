# PaperMC 26.4 Server

## Syarat
- Java 25 (Paper 26.x butuh Java 25). Cek dengan `java -version`.
- RAM minimal 4 GB disarankan.

## Cara pakai
1. `bash setup.sh` — mengunduh `paper.jar` build terbaru 26.4 dari PaperMC dan memverifikasi SHA-256.
   Sumber download resmi: https://papermc.io/downloads/paper
2. `./start.sh` — jalankan server pertama kali (akan membuat `eula.txt`).
3. Buka `eula.txt`, ubah `eula=false` menjadi `eula=true`, lalu jalankan `./start.sh` lagi.
4. Server berjalan di port `25565` (LAN). Untuk akses dari internet, pakai tunnel seperti playit.gg:
   - Download playit agent: https://playit.gg/download
   - Dokumentasi: https://playit.gg/docs

Catatan: `paper.jar` dan folder dunia (`world*`) tidak di-commit ke Git (lihat `.gitignore`).
