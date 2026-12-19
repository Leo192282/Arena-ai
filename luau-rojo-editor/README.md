# Lunyx Luau Studio

Editor desktop Windows x64 untuk proyek **Rojo lokal**, bukan executor Roblox dan tidak menyuntikkan kode ke proses Roblox. Editor membuka satu `.project.json`, mencari file `.luau` di bawah folder proyek, mengedit dan menyimpannya, menjalankan CLI Luau resmi sebagai proses anak, serta menjalankan Rojo serve untuk plugin Studio. Panel output menampilkan stdout, stderr, dan kode keluar. Hentikan proses dengan tombol ■. `Ctrl+S` menyimpan dan `Ctrl+Enter` menyimpan kemudian menjalankan file aktif.

## Pakai

1. Jalankan `Lunyx-Luau-Studio-1.0.0-win-x64.exe` di Windows x64. Executable portable ini tidak ditandatangani; Windows mungkin menampilkan SmartScreen. Hanya jalankan build yang Anda percayai.
2. Klik **Salin contoh**, pilih folder tujuan baru, lalu **Buka proyek** dan pilih `LunyxRojoSample/default.project.json`. Alternatifnya buka file `.project.json` proyek sendiri.
3. Pilih `scripts/hello.luau`, edit jika diinginkan, lalu **Run Luau**. Perubahan disimpan terlebih dahulu. Pesan dan kesalahan muncul di OUTPUT. Script berjalan dengan working directory folder script; `require('./modules/greeting')` pada contoh menggunakan Luau CLI resmi.
4. Untuk sinkronisasi Studio, instal plugin resmi Rojo mengikuti [petunjuk Rojo](https://rojo.space/docs/v7/getting-started/installation/). Buka place di Roblox Studio, klik **Start Rojo** di editor, lalu hubungkan plugin ke `localhost:34872`. Rojo yang dibundel versi 7.8.1; gunakan plugin Rojo yang kompatibel. Periksa panel OUTPUT apakah server benar-benar berhasil dimulai.
5. Setelah terhubung, perubahan file di disk disinkronkan melalui Rojo ke Studio; klik **Play** di Studio dan lihat **View → Output** untuk script Roblox. Contoh `src/server/Main.server.luau` dan `src/client/Main.client.luau` memakai API Roblox. `src/shared/Greeting.luau` adalah ModuleScript.

Jalankan hanya script yang dipercaya: **proses terpisah bukan sandbox keamanan** dan tidak membatasi pemakaian CPU/memori atau akses yang dimiliki proses runtime. CLI standalone tidak menyediakan `game`, `Instance`, layanan, atau lingkungan API Roblox. Gunakan Play di Studio untuk kode tersebut. Rojo serve tidak diautentikasi; aplikasi memaksa `127.0.0.1:34872`, tetapi proses lokal lain tetap dapat mengaksesnya. Hentikan Rojo saat tidak digunakan dan hindari proyek tak tepercaya. Rojo membaca konfigurasi proyek; `$path` yang menunjuk ke luar folder proyek dapat tetap diakses Rojo, meskipun editor hanya menampilkan file di dalam folder proyek. Editor mengabaikan symlink, `.git`, `node_modules`, `vendor`, `dist`, dan `build`; batas file 5 MB. File yang diubah aplikasi lain tidak akan ditimpa secara sengaja: buka ulang file setelah menyalin perubahan editor. Tidak ada sinkronisasi balik Studio→file yang diaktifkan oleh editor.

## Build Windows x64

Diperlukan Windows 10/11 x64, Node.js **22.22.3** dengan npm, Git dan koneksi ke npm/GitHub. Di PowerShell:

```powershell
git clone https://github.com/Leo192282/Arena-ai.git
cd Arena-ai/luau-rojo-editor
npm ci
npm run prepare:tools
npm test
npm run test:integration
npm run package:win
```

Hasil: `release/Lunyx-Luau-Studio-1.0.0-win-x64.exe`. Checkout commit yang diinginkan sebelum `npm ci` agar kode dan `package-lock.json` cocok. `prepare:tools` mengunduh binary resmi Luau 0.751 dan Rojo 7.8.1, memeriksa SHA-256 arsip yang dipin sebelum mengekstrak binary. Versi npm juga dipin melalui lockfile. Workflow `.github/workflows/lunyx-luau-windows.yml` melakukan langkah serupa pada `windows-2022` dan mengunggah executable sebagai Actions artifact. Build ini dirancang dapat diulang dari versi yang dipin, tetapi tidak menjanjikan byte-for-byte identik karena lingkungan build dan metadata dapat berbeda. Untuk build sumber, pastikan arsip dan lockfile tersedia; tidak perlu mengunduh plugin untuk membangun, hanya untuk sinkronisasi Studio.

Build memakai Electron + CodeMirror dan memuat kode aplikasi lokal dengan context isolation dan Node integration nonaktif di renderer. Luau dan Rojo dikemas terpisah; informasi lisensi dan tautan source ada di `licenses/`. Dependency produksi npm saat terakhir diperiksa tidak melaporkan advisory; dependency build memiliki advisory transitive. Jangan gunakan lingkungan build untuk proyek tak tepercaya.

## Batas pengujian

`npm test` menguji operasi file, penolakan symlink luar proyek, serta output dan exit proses. `npm run test:integration` menjalankan Luau resmi pada contoh dan error Roblox API, serta memeriksa `rojo build` dan serve loopback. Pengujian tersebut tidak menggantikan pengujian manual GUI Windows, instalasi plugin, sinkronisasi, atau Play mode di Roblox Studio.
