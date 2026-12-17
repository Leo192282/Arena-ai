# Lunyx Catur

Game catur offline untuk Android 8.0+ dengan aset asli, terinspirasi oleh aplikasi catur klasik. Bukan aplikasi resmi Chess Prince dan bukan salinan persisnya.

## Fitur
- Lawan komputer (10 tingkat) atau dua pemain lokal, aturan legal lengkap melalui chess.js.
- Petunjuk, undo, promosi bidak, penyimpanan permainan lokal, suara, dan tujuh tema papan.
- Papan 3D yang dapat diputar, tampilan atas (2D), serta balik papan.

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

APK debug ada di `android/app/build/outputs/apk/debug/app-debug.apk`. Build GitHub Actions juga menjalankan tes dan menyediakan artefak. APK debug ditandatangani dengan debug key, bukan untuk rilis Play Store. Size APK dan ruang terpasang bergantung pada build dan perangkat.

Dibuat dengan Three.js (MIT) dan chess.js (BSD-2-Clause); dependencies dan lisensinya tersedia di npm. Model buah dan papan dibuat secara prosedural dan ikon dibuat khusus untuk proyek ini.
