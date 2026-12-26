# ScanHarga — Cek Harga Asli Barang

Aplikasi Android untuk **scan barcode barang dan melihat harga aslinya**:
harga asli (harga normal/resmi), harga termurah yang tercatat, persentase
hematnya, dan perbandingannya antar toko.

## Fitur

- **Scan barcode/QR pakai kamera** (EAN-13, EAN-8, UPC, Code-128, QR)
- **Foto barcode** langsung dari kamera — cocok untuk barcode yang sulit di-scan live
- **Scan dari galeri** dan **input barcode manual**
- **Database harga bawaan**: 20 barang sembako/minuman Indonesia (Indomie, Aqua,
  beras, Minyakita, gula, telur, susu, dst.) lengkap dengan harga asli dan harga per toko
  (Indomaret, Alfamart, Warung/Pasar, Marketplace)
- **Lookup online Open Food Facts** untuk barcode yang belum ada di database:
  nama barang & merek asli diambil dari database terbuka, harga ditandai jelas sebagai *estimasi*
- **Koleksi Harga Saya**: simpan pengamatan harga aslimu sendiri (tersimpan di perangkat,
  diprioritaskan saat scan berikutnya) — makin akurat untuk daerahmu
- **Cari barang** berdasarkan nama/merek/kategori/barcode
- **Riwayat scan** otomatis
- **Bagikan hasil** (Web Share / salin ke clipboard)
- Jalan offline untuk database lokal; butuh internet hanya untuk lookup produk baru

> Catatan sumber harga: harga asli di database bawaan adalah harga normal/resmi
> (atau HET bila ada) sebagai referensi awal dan harga toko bersifat contoh awal
> yang bisa berubah. Untuk barcode baru, harga berlabel **Estimasi** — periksa harga
> di label/toko lalu simpan versi akuratnya di tab **Koleksi**.

## Cara dapat APK

### Cara 1 — Unduh file `ScanHarga.apk` dari repo (paling mudah)
1. File **`ScanHarga.apk`** di root branch ini diperbarui otomatis oleh GitHub Actions setiap build berhasil.
2. Unduh file tersebut, salin ke HP Android, ketuk file-nya, lalu izinkan *install dari sumber tidak dikenal* bila diminta.
3. Alternatif: tab **Actions** → workflow **Build APK ScanHarga** → artifact **`ScanHarga-apk`**; atau buat tag `v*` untuk menempelkannya ke GitHub Release.

### Cara 2 — Build sendiri di komputer
Butuh **JDK 21**, **Android SDK** (atau Android Studio), dan **Node.js ≥ 22** (untuk `cap sync`; bila aset `www/` tidak diubah, build Gradle di folder `android/` bisa langsung jalan tanpa Node):

```bash
bash scripts/build-apk-local.sh
# hasil: dist-apk/ScanHarga.apk
```

Atau cukup buka folder `android/` di Android Studio lalu Run.

### Cara 3 — Coba versi web langsung di browser
Folder `www/` adalah aplikasi web-nya (basis APK ini). Sajikan secara statis, misal:

```bash
python3 -m http.server 8080 --directory www
```

Catatan: kamera live di browser membutuhkan HTTPS (atau `localhost`).

## Struktur proyek

| Path | Isi |
|---|---|
| `www/` | Aplikasi web (HTML/CSS/JS murni, tanpa langkah build) |
| `www/js/data.js` | Database harga bawaan + fungsi estimasi harga |
| `www/js/app.js` | Logika scan, lookup, pencarian, riwayat, koleksi |
| `www/vendor/html5-qrcode.min.js` | Library scanner barcode (dijual offline dalam APK) |
| `android/` | Proyek Android (Capacitor) — izin kamera di `AndroidManifest.xml` |
| `capacitor.config.json` | Konfigurasi aplikasi (`id.scanharga.app`) |
| `.github/workflows/build-apk.yml` | Build otomatis APK di GitHub Actions |
| `scripts/build-apk-local.sh` | Build APK lokal |

## Teknologi

- Capacitor 9 (WebView) + Android Gradle Plugin 8.13, compileSdk 36, JDK 21
- Scanner: [html5-qrcode](https://github.com/mebjas/html5-qrcode) (ZXing)
- Lookup produk: [Open Food Facts](https://world.openfoodfacts.org) API

## Izin aplikasi

- `CAMERA` — untuk scan barcode (live & foto)
- `INTERNET` — untuk lookup produk Open Food Facts

## Lisensi

Penggunaan pribadi/belajar. Data harga pengguna tersimpan lokal di perangkat masing-masing.
