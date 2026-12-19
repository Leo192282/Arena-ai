# Asisten Melayang

Aplikasi Android 8.0+ dengan kontrol mengambang dan papan catur manual. Saran memakai chesslib 1.3.7 (Apache-2.0, sumber disertakan di `app/src/main/java/com/github/bhlangonijr/chesslib`) dan heuristik material sederhana dengan pemeriksaan balasan satu langkah. Ini bukan model bahasa atau mesin catur kuat. Tidak menganalisis rokade/en passant karena editor tidak menyimpan riwayat. Pastikan posisi dan giliran benar; posisi historis ilegal lain tidak selalu terdeteksi.

Izin overlay diperlukan untuk gelembung. Izin akses penggunaan opsional dan hanya dibaca saat tombol **Aplikasi aktif** ditekan; Android menyediakan event terakhir dalam dua menit, yang bisa terlambat dan tidak menjamin aplikasi saat ini. Aplikasi tidak membaca isi layar atau jaringan, tidak menyimpan riwayat penggunaan dan tidak mengirim data. Tombol di gelembung membuka aplikasi penuh untuk catur; papan bukan overlay di atas permainan.

Build menggunakan JDK 17, Gradle 8.7, Android SDK 35: `gradle -p asisten-melayang testDebugUnitTest assembleDebug`. APK: `app/build/outputs/apk/debug/app-debug.apk`. Izin, tampilan dan overlay perlu diuji di perangkat Android.
