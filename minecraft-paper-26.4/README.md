# PaperMC 26.4 Server

## Cara pakai
1. `bash setup.sh`
   - Jika Java belum ada, Java 25 (Temurin) dipasang otomatis lewat `.venv` (paket `jdk4py`).
   - Mengunduh `paper.jar` build terbaru 26.4 dari PaperMC, lalu memverifikasi SHA-256.
   - Kalau `paper.jar` sudah ada dan valid, langkah unduh dilewati (pakai `--force` untuk unduh ulang).
2. `./start.sh` — jalankan server pertama kali (membuat `eula.txt`).
3. Ubah `eula=false` menjadi `eula=true` di `eula.txt`, lalu jalankan `./start.sh` lagi.
4. Server di port `25565`.

### Opsi `setup.sh`
```bash
bash setup.sh                     # build terbaru 26.4
bash setup.sh --locked            # pakai URL + SHA-256 dari paper-build.lock (tanpa API)
PAPER_BUILD=71 bash setup.sh      # pin build tertentu
PAPER_VERSION=26.4.1 bash setup.sh  # versi lain (lihat catatan channel di bawah)
bash setup.sh --force             # unduh ulang paper.jar
```

### Memori
`start.sh` otomatis pakai 75% RAM fisik, maksimal 4G. Override:
```bash
PAPER_MEM=6G PAPER_XMS=2G ./start.sh
```

## Kalau unduh otomatis gagal
Beberapa lingkungan (misalnya sandbox CI/agent) hanya boleh konek ke host tertentu,
sehingga `fill.papermc.io` / `fill-data.papermc.io` tidak bisa diakses. Kalau `setup.sh`
berhenti dengan pesan "unduhan gagal", script akan mencetak URL + SHA-256 yang benar.
Unduh manual dari browser, taruh sebagai `paper.jar` di folder ini, lalu:

```bash
python3 -c 'import hashlib;print(hashlib.sha256(open("paper.jar","rb").read()).hexdigest())'
# bandingkan dengan PAPER_SHA256 di paper-build.lock
./start.sh
```

Build yang tercatat (26 Des 2026):

| Versi | Build | Channel | Ukuran | SHA-256 (awal) |
|-------|-------|---------|--------|----------------|
| 26.4 | 71 | ALPHA | 55.686.025 B | `78efd34434bddbce…` |
| 26.4.1 | 90 | BETA | 55.763.721 B | `4fe63c65668d856c…` |

URL lengkap + hash ada di `paper-build.lock`.

## Catatan channel
Minecraft/Paper 26.4 masih baru, jadi build 26.4 saat ini berlabel **ALPHA** dan
26.4.1 berlabel **BETA** (belum STABLE). Untuk server yang dipakai orang banyak,
pertimbangkan menunggu build STABLE atau siap-siap rollback.

## Akses dari internet (playit.gg)
- Download agent: https://playit.gg/download
- Dokumentasi: https://playit.gg/docs
- Jalankan agent playit, buat tunnel TCP ke `127.0.0.1:25565` (atau `localhost:25565`) di dashboard playit.

## Catatan
- `paper.jar`, `.venv/`, dan folder dunia tidak di-commit (lihat `.gitignore`).
- `paper-build.lock` di-commit supaya unduhan tetap reproducible walau API berubah.
