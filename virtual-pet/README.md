# Piko — Virtual Pet 3D (Fase 1)

Fondasi game hewan virtual orisinal untuk browser. Karakter dan ruangan adalah model 3D prosedural, bukan aset dari game lain. Lihat `SPEC.md` untuk seluruh roadmap.

## Menjalankan

Memerlukan Node.js 22.12+ (versi terbaru disarankan).

```sh
npm ci
npm run dev
```

Buka alamat Vite yang ditampilkan. `npm test` menjalankan pengujian kebutuhan, offline, penyimpanan dan navigasi; `npm run build` memeriksa TypeScript dan membuat build produksi. `npm run test:browser` membutuhkan Chrome/Chromium lokal, atau atur `CHROME_PATH` ke executable-nya.

## Yang sudah ada

- Pet 3D placeholder dengan kedip, napas, ekor dan perubahan ekspresi sederhana; 5 ruangan orisinal.
- Empat meter kebutuhan (hygiene = rata-rata toilet dan cleanliness), navigasi dan halaman, profil nama, simpan/reset lokal.
- Status maju berdasarkan waktu riil setiap detik dan saat kembali, dengan batas offline 24 jam. Jam tidur dalam gelap didukung oleh mesin status, tetapi kontrol tidur belum dibuat.
- Loader GLB/GLTF opsional di `src/components/pet/PetModel.tsx`. Letakkan model berlisensi di `public/models`, atur `PET_MODEL_URL` di `src/data/config.ts` ke `/models/nama.glb`. Model sebaiknya menghadap +Z, tinggi sekitar 2,5 unit dan titik dasar pada y=0. Animasi bernama `Idle` diputar jika ada; bila tidak, animasi pertama digunakan. Jika model gagal dimuat, placeholder tampil kembali.

## Belum termasuk

Hanya fase 1. Suara/mikrofon, interaksi elus, mainan, makan, mandi, penyakit, tidur yang bisa dikontrol, perjalanan, kostumisasi, dan mini-game belum diimplementasikan. Saldo/level yang terlihat adalah state awal, belum dapat diperoleh atau dibelanjakan. Ini aplikasi web, **belum APK**. WebGL diperlukan; performa dan kompatibilitas bergantung pada perangkat.

Data disimpan di localStorage browser/perangkat, bukan akun. Reset atau menghapus data browser menghapus progres. Hindari menyimpan data penting di penyimpanan ini.
