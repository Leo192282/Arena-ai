# Menambahkan model super-resolution TFLite

Model tidak diunduh oleh aplikasi dan tidak disertakan di repository. Gunakan model ESRGAN/Real-ESRGAN TFLite yang izinnya memperbolehkan distribusi/pemakaian Anda.

1. **Pilih dan verifikasi model.** Pastikan sumber serta lisensinya dapat dipercaya. Engine ini mengharapkan input tensor NHWC RGB `[1, H, W, 3]` bertipe `float32` (nilai RGB 0–1), `uint8`, atau `int8` terkuantisasi; output NHWC RGB/RGBA harus lebih besar daripada input. Model statis 128×128 atau 256×256 lebih cocok. Engine membaca ukuran dan tipe tensor dari metadata TFLite.
2. **Salin file ke assets.** Ubah nama file menjadi `super_res.tflite`, lalu letakkan di `app/src/main/assets/super_res.tflite`. Folder `assets/` sudah disediakan. Jangan commit model besar/berlisensi tanpa izin; pola `.gitignore` mengabaikan file `*.tflite`.
3. **Build dan uji pada perangkat.** Jalankan Gradle Sync lalu build APK. Saat memproses foto, aplikasi mencoba GPU delegate dan otomatis beralih ke CPU jika tidak tersedia. Jika model tidak dapat dibuka, bentuk tensor tidak cocok, atau memori tidak cukup, aplikasi tetap memakai **Enhance CPU** bertile.

Perhatikan bahwa beberapa konversi ESRGAN menggunakan rentang `[-1, 1]`, saluran BGR, atau preprocessing khusus. Sesuaikan model saat ekspor agar cocok dengan kontrak RGB di atas; jangan menganggap semua file TFLite kompatibel hanya karena ekstensi filenya `.tflite`. Tile diproses satu per satu dengan overlap, sementara safety guard tetap membatasi ukuran bitmap output final sesuai memori perangkat.
