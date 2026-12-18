# UltraZoom AI Cam

Proyek kamera Android Kotlin dengan Jetpack Compose Material 3, CameraX, Camera2 Interop, TFLite opsional, pemrosesan gambar tiled, dan penyimpanan MediaStore. Minimum Android 8.0 (API 26), target Android 14 (API 34).

## Fitur yang tersedia

- Preview kamera belakang/depan, tap-to-focus dan focus lock, kompensasi exposure, flash, grid 3×3, dan kontrol pinch/preset zoom.
- Zoom CameraX sampai batas native kamera; di atasnya preview memakai crop digital halus sampai 100×. Pengaturan **Unlock Extreme 500x** membuka batas software sampai 500×.
- Foto kualitas tinggi CameraX (`CAPTURE_MODE_MAXIMIZE_QUALITY`, JPEG 98) dengan Camera2 Interop untuk edge/noise-reduction/aberration mode kualitas tinggi. Bila kamera menolak opsi tersebut, binding otomatis dicoba ulang dengan konfigurasi standar.
- HDR/Night CameraX Extensions hanya dipakai bila perangkat melaporkan dukungan; mode standar menjadi fallback.
- Toggle burst 3-frame dengan alignment translasi grayscale dan penggabungan per tile; gerakan besar memilih satu frame paling tajam.
- Denoise edge-aware, sharpening ringan, tone/shadow recovery, dan peningkatan vibrance di background.
- Pilihan HD, 4K AI, dan 8K AI. Model TFLite opsional diproses per tile dengan overlap; tanpa model, aplikasi memakai multi-step CPU enhancement. Output dibatasi otomatis bila pemeriksaan heap menunjukkan risiko OOM.
- Video CameraX memakai kualitas tertinggi yang didukung (UHD → FHD → HD → SD), stabilisasi hanya jika capability perangkat mendukung, dan mencoba FPS 60 hanya bila rentang kamera tersedia. Jika tidak, CameraX memakai fallback aman.
- Review split **Kamera Asli vs Enhanced**, info ukuran output, share, hapus, serta proses ulang ke ukuran lebih besar.
- Foto/video masuk ke `Pictures/UltraZoom AI Cam` dan `Movies/UltraZoom AI Cam` melalui MediaStore.

## Build APK

### Prasyarat

- **JDK 17**. Android Studio dapat memakai JetBrains Runtime (JBR) bawaan; pastikan **Settings → Build, Execution, Deployment → Build Tools → Gradle → Gradle JDK** menunjuk ke JDK/JBR 17.
- Android Studio dan **Android SDK Platform 35**. Aplikasi di-compile dengan API 35 tetapi `targetSdk` tetap **34**; minimum perangkat yang didukung API 26.
- Gradle Wrapper proyek mengunci **Gradle 8.9**, pasangan yang sesuai dengan Android Gradle Plugin **8.7.3**. Wrapper akan mengunduh Gradle 8.9 pada pemakaian pertama.

### Android Studio

1. Buka folder repository di Android Studio.
2. Pilih Gradle JDK 17 bila diminta, pasang Android SDK Platform 35 lewat **SDK Manager**, lalu tunggu Gradle Sync.
3. Pilih **Build → Build Bundle(s) / APK(s) → Build APK(s)**.

### Terminal Windows

Jalankan dari root proyek lewat PowerShell:

```powershell
.\gradlew.bat :app:assembleDebug
```

Atau lewat Command Prompt:

```bat
gradlew.bat :app:assembleDebug
```

Jika JDK 17 tidak ditemukan, set `JAVA_HOME` ke folder instalasi JDK 17 (folder yang berisi `bin\java.exe`) dan tambahkan `%JAVA_HOME%\bin` ke `PATH`. Jika Android SDK tidak ditemukan, buat file `local.properties` di root proyek dengan baris `sdk.dir=C:/Users/<nama>/AppData/Local/Android/Sdk` (sesuaikan lokasi; jangan commit file lokal ini).

### Terminal macOS/Linux

```bash
./gradlew :app:assembleDebug
```

APK debug akan berada di:

```text
app/build/outputs/apk/debug/app-debug.apk
```

### Build dan unduh lewat GitHub Actions

Workflow [`.github/workflows/build-apk.yml`](.github/workflows/build-apk.yml) membangun APK pada GitHub-hosted Ubuntu dengan JDK 17 dan Android SDK Platform 35. Workflow berjalan otomatis setelah push ke `main` atau branch `arena/**`, dan dapat dijalankan manual. Setelah file workflow ini masuk ke branch default (`main`):

1. Buka tab **Actions** di repository GitHub.
2. Pilih **Build Android debug APK**, lalu klik **Run workflow** dan jalankan pada `main`.
3. Setelah run selesai dengan status berhasil, buka halaman run tersebut dan unduh artifact **UltraZoom-AI-Cam-debug-APK** dari bagian **Artifacts**.
4. Ekstrak ZIP artifact untuk mendapatkan `app-debug.apk`.

Artifact tersedia selama 14 hari. Workflow hanya membuat APK debug dan tidak memerlukan password, token, atau keystore tambahan.

Build yang berhasil hanya membuktikan APK dapat dibuat. **Belum membuktikan** kamera, zoom, stabilisasi, atau perekaman berfungsi benar di semua perangkat; uji hasil APK pada perangkat Android sungguhan.

## Menambahkan model TFLite opsional

Lihat [`scripts/get_model_info.md`](scripts/get_model_info.md). Letakkan model yang kompatibel di:

```text
app/src/main/assets/super_res.tflite
```

Model yang disarankan menerima tensor NHWC RGB `[1, tinggi, lebar, 3]` (`float32` 0–1 atau `uint8` terkuantisasi) dan mengeluarkan RGB/RGBA dengan ukuran spasial lebih besar. Input dinamis akan dicoba pada 128×128; model statis berukuran tile 128×128 atau 256×256 lebih sesuai. Delegate GPU dicoba lebih dahulu, lalu engine mencoba CPU. Model yang tidak sesuai atau gagal dimuat akan memakai CPU fallback tanpa menghentikan kamera.

Jangan mengunduh model otomatis dari aplikasi. Periksa asal, lisensi, skema tensor, kebutuhan normalisasi, dan ukuran file sebelum menyalin model. Tanpa file model, aplikasi langsung berjalan di mode **Enhance CPU**.

## Batasan yang perlu diketahui

- Angka 100×/500× di luar zoom hardware adalah magnifikasi digital/crop, bukan zoom optik. Pada foto, crop ekstra diterapkan sebelum upscaling; pada video, magnifikasi software hanya untuk preview dan file rekaman mengikuti batas hardware. Detail yang tidak direkam sensor tidak dapat dipulihkan oleh software.
- Label 4K/8K mengacu pada ukuran bitmap hasil upscaling perangkat lunak, bukan kemampuan native kamera. Safety guard dapat menurunkan ukuran output pada perangkat yang kekurangan memori.
- Model ESRGAN/TFLite tidak disertakan. CPU fallback melakukan resampling bertahap dan enhancement ringan; hasilnya bukan inferensi AI dan tidak menjamin detail baru.
- Resolusi dan FPS video mengikuti capability kamera/perangkat. Aplikasi tidak dapat memaksa kamera yang hanya mendukung HD menjadi perekam UHD/60 FPS.
- Burst membantu mereduksi noise bila frame cukup stabil. Gerakan subjek besar akan membuat sistem memilih satu frame untuk menghindari ghosting.
- Aplikasi meminta izin kamera dan mikrofon; mikrofon opsional untuk video. Izin tulis hanya diperlukan pada Android 9 dan lebih lama.

## Struktur utama

```text
app/src/main/java/com/ultrazoom/aicam/
  camera/       CameraController, UltraZoomManager, VideoController
  processing/   BitmapUtils, BurstStacker, ImageEnhancer, SuperResolutionEngine
  storage/      MediaStoreHelper
  ui/           CameraScreen, CompareScreen, SettingsSheet, ZoomMiniMap, Theme
  MainActivity.kt
scripts/        panduan model TFLite
gradle/wrapper/ Gradle Wrapper 8.9
```
