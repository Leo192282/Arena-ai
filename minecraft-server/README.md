# ⛏️ Server Minecraft — PaperMC

Server Minecraft **Java Edition** siap jalan, berbasis **PaperMC** (lebih cepat dari server vanilla dan mendukung plugin). Ada dua cara menjalankan:

| Cara | Cocok untuk | Syarat |
|---|---|---|
| **A. Docker (disarankan)** | PC & VPS, paling rapi, auto-update mudah | Docker + Docker Compose |
| **B. Manual (tanpa Docker)** | PC/laptop biasa | Java 21+ |

---

## A. Cara 1 — Docker (disarankan)

### 1. Salin konfigurasi & edit

```bash
cd minecraft-server
cp .env.example .env
nano .env        # sesuaikan: OPS (username admin kamu), RCON_PASSWORD, MEMORY
```

> `OPS=` isi dengan **username Minecraft kamu**, contoh: `OPS=Steve,Alex`.
> `RCON_PASSWORD` wajib diganti dengan kata sandi acak yang panjang.

### 2. Jalankan server

```bash
docker compose up -d
docker compose logs -f    # tunggu sampai muncul "Done (...)"
```

### 3. Masuk ke server

1. Buka Minecraft Java Edition (versi terbaru).
2. **Multiplayer → Add Server**
3. Alamat: `<IP/server>:25565` — di PC sendiri isi `localhost:25565`.

### Perintah sehari-hari

```bash
make up         # jalankan          make down      # matikan
make logs       # lihat log         make restart   # restart
make console    # console admin     make backup    # backup dunia
make update     # update PaperMC
```

Di console admin kamu bisa mengetik: `op <username>`, `list`, `save-all`, `stop`.

---

## B. Cara 2 — Manual (tanpa Docker, butuh Java 21)

```bash
# Install Java 21 (contoh Debian/Ubuntu):
sudo apt update && sudo apt install -y openjdk-21-jre-headless

cd manual
chmod +x install-and-start.sh start.sh
./install-and-start.sh        # otomatis unduh PaperMC terbaru & menjalankan server
```

> Untuk menjalankan berikutnya tanpa unduh ulang: `./start.sh`
> RAM lebih besar: `MEMORY=4G ./start.sh`
> Versi tertentu: `MC_VERSION=1.21.4 ./install-and-start.sh`
>
> Config manual ada di `server.properties`, tuning performa di `config/spigot.yml`,
> `config/paper-global.yml`, `config/bukkit.yml`. Untuk auto-start di VPS lihat
> contoh unit systemd di folder `systemd/`.

---

## ⚙️ Pengaturan penting (file `.env`)

| Variabel | Default | Keterangan |
|---|---|---|
| `MC_VERSION` | `LATEST` | Versi Minecraft. Isi mis. `1.21.4` untuk mengunci versi. |
| `MEMORY` / `MAX_MEMORY` | `2G` | RAM server. 2G cukup <10 pemain, 4G untuk 10–30 pemain. |
| `MAX_PLAYERS` | `20` | Batas pemain bersamaan. |
| `GAMEMODE` | `survival` | `survival` / `creative` / `adventure` |
| `DIFFICULTY` | `normal` | `peaceful` / `easy` / `normal` / `hard` |
| `ONLINE_MODE` | `TRUE` | `TRUE` = hanya akun premium berbayar (disarankan). |
| `OPS` | *(kosong)* | Username admin, pisahkan koma. |
| `ENABLE_WHITELIST` | `false` | Aktifkan bila server hanya untuk teman terpilih; isi `WHITELIST=user1,user2`. |
| `SERVER_PORT` | `25565` | Port server. |

Setelah mengubah `.env`: `docker compose up -d --force-recreate` (atau `make restart` untuk hal sederhana).

## 🔌 Plugin

Lihat [`plugins/README.md`](plugins/README.md) — rekomendasi EssentialsX, LuckPerms, WorldEdit, dll.

## 💾 Backup & restore

```bash
./scripts/backup.sh                        # → backups/minecraft-<tanggal>.tar.gz (retensi 30 hari)
./scripts/restore.sh backups/<file>.tar.gz # menimpa data lama (ada konfirmasi + backup pengaman)
```

Disarankan membuat backup sebelum update versi/plugin besar. Untuk jadwal otomatis
di VPS, tambahkan backup ke cron, contoh tiap hari 04:00 WITA:

```cron
0 4 * * * cd /path/ke/minecraft-server && ./scripts/backup.sh >> backups.log 2>&1
```

## 🌐 Dibuka untuk teman-teman (online)

- **Port forwarding:** teruskan port `25565/TCP` di router ke perangkat server.
- **VPS:** buka port di firewall, contoh Ubuntu:
  ```bash
  sudo ufw allow 25565/tcp
  ```
- **Tanpa port forwarding:** gunakan layanan tunnel seperti Playit.gg / ngrok (TCP).
- Jangan pernah membuka port RCON (`25575`) ke publik — di konfigurasi ini port itu
  hanya terikat ke `127.0.0.1` (localhost), jadi aman.

## 🛠️ Troubleshooting

| Gejala | Penyebab & solusi |
|---|---|
| Server langsung berhenti, log menyebut EULA | Pastikan `EULA=TRUE` di `.env` (Docker) / `eula=true` di `manual/eula.txt`. |
| `Address already in use` | Port 25565 sudah dipakai aplikasi lain. Ganti `SERVER_PORT` di `.env`. |
| Tidak bisa masuk: *"not whitelisted"* | Aktifkan username kamu: isi `WHITELIST=<user>` & `ENABLE_WHITELIST=true`, atau matikan whitelist. |
| Tidak bisa masuk: *"outdated client/server"* | Versi Minecraft kamu ≠ versi server. Samakan versinya (atur `MC_VERSION`). |
| Server berat/lag | Naikkan `MEMORY`, turunkan `VIEW_DISTANCE` ke 6–8, pasang plugin `spark` untuk diagnosa. |
| Mode manual: `UnsupportedClassVersionError` | Java terlalu tua — Paper terbaru butuh **Java 21+**. |

## 📁 Struktur folder

```
minecraft-server/
├── docker-compose.yml   # definisi server (Docker)
├── .env.example         # contoh konfigurasi — salin jadi .env
├── Makefile             # shortcut: make up/logs/backup/dll
├── scripts/             # backup.sh, restore.sh, console.sh, update.sh
├── plugins/README.md    # rekomendasi plugin
├── systemd/             # contoh service auto-start (mode manual di VPS)
└── manual/              # mode tanpa Docker: install-and-start.sh + config
    ├── server.properties
    ├── eula.txt
    └── config/          # spigot.yml, paper-global.yml, bukkit.yml (tuning performa)
```
