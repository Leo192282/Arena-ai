# Lunyx Catur

Game catur offline untuk Android 8.0+ dengan aset asli, terinspirasi oleh aplikasi catur klasik. Bukan aplikasi resmi Chess Prince dan bukan salinan persisnya.

## Fitur
- Lawan komputer (10 tingkat) atau dua pemain lokal, aturan legal lengkap melalui chess.js.
- Petunjuk, undo, promosi bidak, penyimpanan permainan lokal, suara, dan tujuh tema papan.
- Papan kayu bertekstur dengan bayangan 3D, bidak bergaya gading dan hitam, tampilan atas (2D), serta balik papan.
- Masing-masing jenis bidak memiliki animasi gerak sendiri; rokade menggerakkan raja dan benteng, promosi berubah saat pion tiba.
- Mode efek dramatis yang dapat dimatikan di menu dan disimpan: penanda ancaman, garis bidik, getaran bidak, peringatan ratu/raja, suara, efek tangkapan dan animasi skakmat.

Peringatan hanya untuk pihak yang akan jalan (dalam mode komputer: hanya saat giliran pemain). Penyerang dihitung dari langkah tangkapan legal, termasuk en passant. Warna oranye berarti terdapat penjaga secara geometris, bukan jaminan bidak aman atau pertukaran menguntungkan; analisis tidak menghitung seluruh rangkaian pertukaran dan penjaga yang terikat masih dapat terhitung. Bidak yang tidak dijaga berwarna merah, ratu serta skak berwarna merah gelap. Pilihan hint tetap hijau.

Puzzle, mata uang, dan sistem bintang tidak termasuk. WebGL dan Android System WebView yang cukup baru diperlukan. Kemampuan dan performa dapat berbeda menurut perangkat.

## Build

Memerlukan Node.js 22+, Java 17, Android SDK 35 dan Android build tools; akses Maven Google diperlukan. Dari direktori ini:

```sh
cd web
npm ci
npm test
npm run build
mkdir -p ../android/app/src/main/assets
cp -r dist/. ../android/app/src/main/assets/
cd ../android
./gradlew assembleDebug
```

APK debug ada di `android/app/build/outputs/apk/debug/app-debug.apk`. Build GitHub Actions juga menjalankan tes dan menyediakan artefak. APK debug ditandatangani dengan debug key CI, bukan untuk rilis Play Store. Setiap build CI dapat memiliki kunci berbeda: pemasangan di atas versi lama mungkin gagal dan mengharuskan menghapus versi lama (beserta penyimpanan lokalnya). Size APK dan ruang terpasang bergantung pada build dan perangkat.

Dibuat dengan Three.js (MIT) dan chess.js (BSD-2-Clause); dependencies dan lisensinya tersedia di npm. Model buah dan papan dibuat secara prosedural dan ikon dibuat khusus untuk proyek ini.

Tekstur kayu dibuat khusus untuk proyek ini; tampilannya terinspirasi dari foto acuan dan bukan foto yang digunakan sebagai papan statis.
