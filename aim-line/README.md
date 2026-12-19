# Garis Bantu Android

Overlay manual Android 8.0+; tidak membaca, memodifikasi, atau memasukkan input ke game. Dua titik digeser manual untuk mengatur garis yang memanjang dari titik 1 melewati titik 2. Tombol X menutup overlay. Penyesuaian ukuran layar, bilah sistem, rotasi, dan izin overlay perlu diuji pada perangkat; sebagian game dapat menyembunyikan overlay.

Buka direktori `aim-line` di Android Studio dengan Android SDK 35, Gradle 8.7, dan JDK 17. Jalankan `gradle assembleDebug`; hasilnya `app/build/outputs/apk/debug/app-debug.apk`. Izin tampilan di atas aplikasi lain perlu diaktifkan. Pada Android 13+, izin notifikasi dapat memengaruhi tampilan notifikasi, namun layanan tetap menampilkan statusnya di pengelola aplikasi aktif.
