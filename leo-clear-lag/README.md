# LeoClearLag 1.0.0

Plugin **Paper Minecraft Java 26.4**, Java 25. Dibangun terhadap Paper API `26.4.build.53-alpha`. Paper 26.4 masih eksperimental saat dibuat: uji di server dan dunia **salinan**, lakukan backup terlebih dahulu. Bukan plugin untuk vanilla/Fabric, dan tidak ditujukan untuk Folia. Tidak ada klaim kompatibilitas Spigot/Purpur atau versi Minecraft lain.

## Instalasi
1. Unduh `LeoClearLag-1.0.0.jar`, letakkan di folder `plugins/` server Paper 26.4.
2. Jalankan atau restart server (jangan gunakan `/reload`). Konfigurasi muncul di `plugins/LeoClearLag/config.yml`.
3. Edit konfigurasi, lalu `/lcl reload` sebagai operator; gunakan `/lcl status` untuk memeriksa. File konfigurasi yang salah akan ditolak saat reload; pengaturan aktif tetap dipakai.

## Perilaku dan keamanan

- Otomatis memeriksa dropped item di world/chunk yang sudah dimuat setiap **600 detik server**, dengan peringatan pada 60, 30, 10 dan 5 detik sebelum pembersihan. Detik berdasarkan tick server, jadi berjalan lebih lambat ketika TPS rendah.
- **Hanya** item berumur minimal 120 detik server dan jenis yang masuk allowlist yang dihapus. Default: COBBLESTONE, DIRT, NETHERRACK, COBBLED_DEEPSLATE. Item pada allowlist tetap bisa bernilai bagi pemain dan akan hilang permanen; komunikasikan kepada pemain dan ubah daftar sesuai kebutuhan. Item dengan metadata (nama, enchantment, data dll.) dan entitas item yang diberi nama dilindungi secara default. Umur entity dapat reset ketika entity dimuat ulang; interval diukur sejak plugin aktif.
- Item lain, inventory, mob, kendaraan, armor stand, dan chunk yang belum dimuat tidak disentuh. Jumlah yang dilaporkan adalah jumlah **entitas item**, bukan jumlah item dalam stack. Pembersihan ini tidak menjamin TPS meningkat dan bukan pengganti profiling lag.
- Atur `auto-enabled: false` untuk menonaktifkan pembersihan otomatis; perintah manual tetap tersedia dan memakai filter yang sama. `worlds: []` berarti semua world yang dimuat. Ganti daftar dengan nama world untuk membatasi. Jangan menambahkan barang berharga ke allowlist. `protect-metadata: false` akan menghapus perlindungan metadata; jangan gunakan kecuali memahami risikonya.

## Perintah dan izin

Izin `leoclearlag.admin` diberikan ke operator secara default. Alias: `/leoclearlag`, `/lcl`, `/clearlag` (bila tidak berbenturan dengan plugin lain).

- `/lcl status`: status dan waktu tersisa.
- `/lcl clear`: meminta konfirmasi pembersihan manual; tanpa countdown broadcast.
- `/lcl confirm`: mengonfirmasi dalam 30 detik, lalu membersihkan item yang memenuhi filter.
- `/lcl cancel`: membatalkan konfirmasi.
- `/lcl reload`: memuat konfigurasi ulang dan mereset timer.

Manual maupun otomatis tidak memuat chunk baru. Jika alias bentrok gunakan `/leoclearlag` atau `/leoclearlag:leoclearlag`. Plugin berjalan di main thread Paper, bukan scheduler Folia.

## Build source

Install JDK 25 dan Maven 3.9+, lalu jalankan:

```sh
cd leo-clear-lag
mvn clean verify
```

Hasil `target/LeoClearLag-1.0.0.jar`. Paper API diunduh dari repositori resmi Paper; dependency lain dari Maven Central. Workflow GitHub Actions membangun, menguji, dan mengunggah JAR. Tidak ada dependency runtime yang dibundel.

## Hasil tes

Build CI pada commit `15229fe` lulus kompilasi dan 3 unit test dengan Java 25. Smoke test menggunakan Paper 26.4 build 53 alpha dalam server sementara: plugin aktif, perintah `status` dan `reload` berhasil, lalu `clear` + `confirm` menghapus satu entitas cobblestone yang memenuhi syarat. Uji tersebut memakai interval/umur minimum khusus untuk tes; countdown otomatis, interaksi pemain, perlindungan metadata dalam game dan performa server ramai belum diuji end-to-end. Build 53 alpha bukan jaminan kompatibilitas semua build 26.4.

JAR hasil tes tersedia di `download/LeoClearLag-1.0.0.jar` (SHA-256 `ca98563e8b56a09424d5724087f72324c40e97ac763b3d12dd3f590854256d83`).
