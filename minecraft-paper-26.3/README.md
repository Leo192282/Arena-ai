# PaperMC 26.3 Server

## Status: terpasang dan SUDAH JALAN ✅ (26 Des 2026)
- Versi: **Paper 26.3 build 277 (STABLE)**, `paper.jar` 55.327.850 byte.
  - SHA-256: `7b1ede07ecd07adea3b6fa1f6438a4e05c9ad7884306f9f91529e702be66c425` — sama persis dengan catatan resmi PaperMC (Fill API).
- Java **25.0.5.1 (Temurin LTS)** terpasang di `.venv` lewat paket Python `jdk4py` (dipakai otomatis kalau Java sistem tidak ada).
- Server sudah berhasil dijalankan sampai `Done` dan membuat world (`world/`, `world_nether/`, `world_the_end/`) di port **25565**.
- `eula=true` sudah disetel sesuai permintaan untuk langsung menjalankan server.
- Folder lama `minecraft-paper-26.4/` sudah dihapus — sekarang pakai 26.3 saja.

### Kenapa `paper.jar` diambil lewat mirror GitHub?
Di sandbox Arena, domain resmi PaperMC/Mojang diblokir (SSL putus) — termasuk `fill.papermc.io`, `piston-data.mojang.com`, Maven, dan `playit.gg`. Jadi `paper.jar` dan jar vanilla (`cache/mojang_26.3.jar`, agar Paperclip tidak perlu mengunduh dari Mojang) diambil lewat mirror GitHub `DarkSpirit006/minecraft-server-jars`, lalu `paper.jar` diverifikasi SHA-256 resmi di atas. Isinya resmi, mirror hanya jalur unduhan.
Di komputer/VPS biasa yang internetnya normal, `bash setup.sh` mengunduh langsung dari PaperMC resmi.

## Cara menjalankan
Di mesinmu sendiri (atau VPS), dengan internet normal:
```bash
cd minecraft-paper-26.3
./start-with-playit.sh     # server + tunnel playit sekaligus (direkomendasikan)
# atau:
./start.sh                 # server saja
```
- RAM default `-Xms4G -Xmx4G`. Sesuaikan lewat env, contoh: `XMS=2G XMX=2G ./start.sh`
- Kalau `paper.jar` belum ada: `bash setup.sh` (pasang Java 25 bila perlu + unduh jar terbaru dari PaperMC).
- Run pertama mengunduh kebutuhan dari Mojang/Maven (butuh internet). Di sandbox ini tahap itu sudah dilewati berkat jar vanilla yang disiapkan di `cache/`.

## Playit (tunnel publik) — script sudah dibuat
- `setup-playit.sh` — jalan pintas setup agent: memakai `playit` yang sudah terpasang bila ada, jika belum mengunduh binary resmi lewat `tunnel.sh`. Jalankan di terminal Linux mesin servermu.
- `tunnel.sh` — mengunduh playit agent resmi (Linux x86_64/arm64/armv7, v2.1.1) ke `tools/` bila belum ada, lalu menjalankannya di terminal.
- `start-with-playit.sh` — menjalankan playit agent di background + server Paper di foreground sekaligus.
- Log playit tersimpan di `playit.log`.

### Langkah pertama kali (sekali saja, butuh akun playit.gg milikmu)
1. Jalankan `./tunnel.sh` (atau `./start-with-playit.sh`).
2. Agent mencetak **URL klaim** di terminal — buka URL itu di browser, login/daftar di playit.gg, dan klaim agent ini.
3. Di panel playit, buat tunnel: **TCP**, alamat lokal `127.0.0.1`, port `25565`.
4. Salin alamat publik dari panel (formatnya `xxxx.playit.gg:port`) — itulah alamat yang dibagikan ke teman untuk join di Minecraft Java Edition.
5. Setelah itu agent akan langsung terhubung setiap kali `tunnel.sh`/`start-with-playit.sh` dijalankan (tidak perlu klaim ulang).

### Alternatif 100% browser: GitHub Codespaces (trial, bukan permanen)
Repo ini punya `.devcontainer/` di root. Di browser: buka repo GitHub → **Code → Codespaces → Create a new codespace**. Devcontainer akan otomatis memasang `python3`/`curl` dan menjalankan `setup.sh` (Java 25 via `jdk4py` + unduh `paper.jar` 26.3 resmi dari PaperMC). Lalu di terminal VS Code web:
```bash
cd minecraft-paper-26.3
./setup-playit.sh
```
Buka link claim yang muncul (kamu sudah login playit) → **Add Agent**. Terakhir buat tunnel **Minecraft Java** ke `127.0.0.1:25565` di dashboard playit, lalu jalankan server: `XMS=1G XMX=2G ./start.sh`.
Catatan jujur: Codespaces mati saat idle dan kuotanya terbatas (±60 jam/bulan free untuk 2-core), dan memang bukan diperuntukkan jadi hosting permanen — ini jalur trial lewat browser saja. Untuk online terus, pakai hosting panel web (daftar via browser; server dapat alamat publik langsung dari host, playit tidak wajib).

> Kenapa tunnelnya belum aktif dari sandbox ini? Unduhan agent (`release-assets.githubusercontent.com` / `playit.gg`) diblokir jaringan sandbox, dan proses klaim mengharuskan login akun playit.gg milikmu di browser. Scriptnya sudah siap — jalankan sekali di komputermu/VPS untuk mengaktifkan tunnelnya. Server Minecraft + preview port 25565 di sandbox bukan alamat publik yang bisa di-join dari Minecraft, jadi playit-lah jalan masuk publiknya.

## Catatan
- `paper.jar`, `.venv/`, `eula.txt`, `server.properties`, `cache/`, `libraries/`, folder dunia, dan binary playit **tidak di-commit** (lihat `.gitignore`) — ukurannya besar dan bersifat lokal.
- Peringatan `Failed to connect` dari authlib (Mojang services) di log sandbox adalah **tidak fatal**: server tetap `Done` dan jalan; itu hanya karena sandbox memblokir layanan profil/auth Mojang. Di internet normal peringatan itu hilang. Login pemain `online-mode=true` juga butuh internet normal ke Mojang.
- Build 278 (23 Des 2026) adalah build stabil terbaru 26.3 di Fill API, tetapi belum ada di mirror yang bisa diakses dari sandbox, jadi yang terpasang build 277. Mau upgrade: di mesin berinternet normal, hapus `paper.jar` lalu `bash setup.sh`, atau unduh manual dari https://papermc.io/downloads/paper (pilih 26.3).
- Paper 26.3 adalah channel **STABLE** (versi stabil terbaru saat ini). World 26.3 tidak bisa diturunkan ke versi lebih lama.
