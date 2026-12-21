# APK/XAPK Dumper

Aplikasi Windows ringan untuk membongkar isi **APK, XAPK, APKS, dan APKM** sebagai arsip ZIP. Tidak perlu memasang Python atau Android SDK.

> Alat ini hanya mengekstrak file. Alat ini tidak menginstal APK, melakukan patch, menandatangani ulang, mendekompilasi bytecode, atau melewati proteksi aplikasi.

## Download langsung untuk Windows

**[Download APK-Dumper.exe](https://github.com/Leo192282/Arena-ai/releases/download/v1.0.0/APK-Dumper.exe)**

Paket ZIP dan versi command-line juga tersedia di halaman [Releases](https://github.com/Leo192282/Arena-ai/releases/latest).

## Cara pakai

1. Jalankan `APK-Dumper.exe`.
2. Pilih file `.apk`, `.xapk`, `.apks`, atau `.apkm`.
3. Pilih folder output, atau gunakan folder yang disarankan otomatis.
4. Klik **Mulai bongkar**.
5. Untuk XAPK/APKS/APKM, APK yang ada di dalam container akan dibongkar ke subfolder `_apk_contents`.

Folder output mempertahankan struktur file dari arsip. Path ZIP yang mencoba keluar dari folder output dan symlink berbahaya akan dilewati.

## Command line

Versi CLI disertakan di paket ZIP:

```text
APK-Dumper-CLI.exe game.xapk -o game_dumped
APK-Dumper-CLI.exe game.apk --no-nested
APK-Dumper-CLI.exe game.xapk -o game_dumped --overwrite
```

## Build dari source

Membutuhkan Python 3.11 atau lebih baru untuk menjalankan source:

```bash
python src/apk_dumper.py
python src/apk_dumper.py sample.xapk -o output
```

Untuk membuat `.exe` Windows, workflow GitHub Actions di `.github/workflows/build-windows.yml` memakai PyInstaller. Jalankan workflow **Build Windows executable** secara manual atau push tag `v*`.
