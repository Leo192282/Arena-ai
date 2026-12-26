# PaperMC 26.4 Server

## Status: bahan-bahan sudah terpasang ✅ (26 Des 2026)
- Java 25.0.5.1 (Temurin LTS) terpasang di `.venv` lewat paket Python `jdk4py` — dipakai `start.sh` kalau Java sistem tidak ada.
- `paper.jar` = **Paper 26.4 build 71** (build ALPHA terbaru seri 26.4, 16 Des 2026), ukuran 55.686.025 byte.
  - SHA-256: `78efd34434bddbce82c796b2a5829ecebe1a7ef96260ecb66d380e0da5c69ddd` — sama persis dengan catatan resmi PaperMC (Fill API).
- Catatan jaringan: di sandbox Arena ini domain `fill.papermc.io`, `piston-data.mojang.com`, dan Maven diblokir, jadi `paper.jar` diambil lewat mirror GitHub `DarkSpirit006/minecraft-server-jars` (file `Paper/paper-26.4-71.jar`) lalu diverifikasi SHA-256 di atas. Di komputer/VPS biasa dengan internet normal, `bash setup.sh` mengunduh langsung dari PaperMC resmi.

## Cara pakai
1. `bash setup.sh`
   - Jika Java belum ada, Java 25 (Temurin) dipasang otomatis lewat `.venv` (paket `jdk4py`).
   - Mengunduh `paper.jar` build terbaru 26.4 dari PaperMC dan memverifikasi SHA-256.
   - Kalau kamu sudah punya `paper.jar` (misalnya diunduh manual dari https://papermc.io/downloads/paper), letakkan di folder ini; setup akan melewatinya.
2. `./start.sh` — jalankan server pertama kali (membuat `eula.txt`).
   - Pada run pertama, Paperclip akan mengunduh `mojang_26.4.jar` dan library dari Mojang/Maven, jadi butuh internet. Di sandbox Arena proses ini terhenti karena jaringan Mojang diblokir (SSL putus) — jalankan di komputermu/VPS.
3. Ubah `eula=false` menjadi `eula=true` di `eula.txt`, lalu jalankan `./start.sh` lagi.
4. Server di port `25565`.
   - Heap default `-Xms4G -Xmx4G` di `start.sh` — sesuaikan dengan RAM mesinmu (sandbox Arena ini hanya ~4 GB total, jadi jangan jalankan server penuh di sini).

## Akses dari internet (playit.gg)
- Download agent: https://playit.gg/download
- Dokumentasi: https://playit.gg/docs
- Jalankan agent playit, buat tunnel TCP ke `127.0.0.1:25565` (atau `localhost:25565`) di dashboard playit.

## Catatan
- `paper.jar`, `.venv/`, `eula.txt`, dan folder dunia tidak di-commit (lihat `.gitignore`).
- Paper 26.4 masih channel **ALPHA** (eksperimental). Build stabil terbaru saat ini adalah 26.3. World yang dibuat di 26.4 tidak bisa diturunkan versinya.
- `start.sh` hanya menambahkan `--add-modules=jdk.incubator.vector` kalau modulnya tersedia (JDK penuh); runtime `jdk4py` di `.venv` tidak memilikinya.
