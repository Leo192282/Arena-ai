# APK & EXE Dumper

Tool analisis statis & unpacker sederhana (tanpa library pihak ketiga / pure Python stdlib) untuk membongkar file **`.apk`** (Android) dan **`.exe` / `.dll`** (Windows PE32/PE32+).

## Fitur

- **APK Dumper**
  - Ekstrak seluruh isi APK (dengan proteksi *Zip Slip* / path traversal).
  - Deteksi `AndroidManifest.xml`, daftar file `classes*.dex`, native library `lib/*/*.so`, dan signature di `META-INF/`.
  - Dump string ASCII & UTF-16 dari file `classes*.dex` ke `dex_strings.txt`.
  - Laporan ringkasan dalam `report.json`.
- **EXE / PE Dumper**
  - Parse DOS header, COFF header, Optional header (PE32 / PE32+).
  - Menampilkan arsitektur (x86/x64/ARM/ARM64), subsystem, entry point, image base, dan waktu kompilasi.
  - Tabel section lengkap beserta nilai **entropi Shannon**.
  - Dump raw tiap section ke folder `sections/`.
  - Dump string ASCII & UTF-16 ke `strings.txt`.
  - Laporan ringkasan dalam `report.json`.
- **Mode GUI & CLI**
  - Tanpa argumen: membuka jendela GUI (Tkinter).
  - Dengan argumen: berjalan di terminal (CLI).

## Cara Menjalankan (Python)

Mode GUI:
```bash
python dumper.py
```

Mode CLI:
```bash
python dumper.py target.apk -o hasil_apk
python dumper.py target.exe -o hasil_exe
```

Opsi tambahan:
- `--no-extract` : hanya buat laporan, tanpa mengekstrak isi APK / section EXE.
- `--no-strings` : lewati proses dump string.

## Cara Build Menjadi `.exe` (Windows)

Karena environment ini berbasis Linux tanpa cross-compiler Windows, Anda dapat mengubah `dumper.py` menjadi `dumper.exe` langsung di Windows dengan mudah:

1. Pastikan Python 3.x sudah terinstall di Windows.
2. Klik dua kali **`build_exe.bat`** (atau jalankan di Command Prompt):
   ```bat
   build_exe.bat
   ```
3. Hasil executable standalone akan tersedia di **`dist\dumper.exe`**.

*(Jika ingin versi CLI/console yang menampilkan output di CMD, hapus opsi `--windowed` di dalam `build_exe.bat`.)*
