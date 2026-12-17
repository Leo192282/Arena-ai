# Lunyx Camera

Aplikasi Android untuk foto dan video dengan CameraX. Memerlukan Android 8.0 (API 26) atau lebih baru dan perangkat berkamera. Proyek terpisah dari mod Minecraft di root repositori.

## Fitur
- Foto JPEG, video MP4 (codec aktual tergantung perangkat), kamera depan/belakang, slider dan preset zoom sesuai batas perangkat, fokus sentuh, kontrol flash/lampu, timer foto, tombol galeri, dan pilihan kualitas video. Ikon berasal dari gambar yang diberikan pengguna.
- Video memprioritaskan 4K/UHD (2160p), lalu Full HD, HD atau SD sesuai dukungan kamera dan encoder. Pilihan Full HD juga tersedia. Foto meminta kualitas tinggi kamera, tidak menjamin detail 4K asli. Foto disimpan ke galeri Pictures/Lunyx Camera; video ke Movies/Lunyx Camera di Android 10+. Android 8–9 menggunakan lokasi galeri default dan meminta izin penyimpanan.
- Mikrofon diminta saat mulai rekam video; bila ditolak, video direkam tanpa suara. Kamera diminta saat aplikasi dibuka.
- Mode Malam, Potret, dan HDR foto menggunakan CameraX Extensions hanya jika kamera mendukung; jika tidak, aplikasi memberi tahu pengguna. Mode Makro tidak disimulasikan.
- Meminta pengurangan noise kamera dan stabilisasi video **jika mode tersebut dilaporkan tersedia**. Ini adalah pemrosesan perangkat, bukan AI super-resolution. Mode FAST untuk video tidak menjamin noise hilang. Zoom dan hasil bergantung sensor, cahaya, dan perangkat. Zoom digital memperbesar piksel dan tidak menciptakan detail baru. Aplikasi tidak menjanjikan telefoto fisik, kualitas setara perangkat lain, atau video 1080p pada kamera yang tidak mendukung.

## Build
JDK 17, Android SDK platform 35, dan internet dibutuhkan. Di folder ini jalankan `./gradlew :app:assembleDebug`. APK debug di `app/build/outputs/apk/debug/app-debug.apk`. APK debug ditandatangani dengan debug key, bukan untuk publikasi Play Store. Hanya pasang file dari sumber yang dipercaya.

## Verifikasi
CI membangun APK debug. Kamera, suara, stabilisasi, kualitas, dan kompatibilitas harus diuji pada HP fisik; emulator tidak menggantikan pengujian kamera nyata. Tidak ada analitik maupun izin internet.
