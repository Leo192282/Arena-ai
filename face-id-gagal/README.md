# Face ID Gagal

Proyek video vertikal thriller berbasis Remotion (React + TypeScript), dengan narasi bahasa Indonesia melalui Microsoft Edge TTS dan SFX/BGM sintetis. Skrip menggunakan `id-ID-ArdiNeural`, rate `-6%` dan pitch `-2Hz`.

## Jalankan

Prasyarat: Node.js 22+, Python 3.10+, FFmpeg **dan ffprobe** di PATH, serta Chrome/Chromium yang didukung Remotion. Download dependensi membutuhkan internet. Edge TTS adalah layanan online gratis tanpa API key; layanan dapat berubah/tidak tersedia atau memerlukan koneksi internet.

```bash
cd face-id-gagal
npm ci
python3 -m pip install -r requirements.txt
npm run generate:assets
npm run typecheck
npm run preview
npm run render
```

Output: `out/face-id-gagal.mp4`, H.264/AAC, 1080×1920, 30 fps. Jika Chrome tidak terdeteksi: `npm run render -- --browser-executable=/path/to/chrome`. Penggunaan Remotion tunduk pada [ketentuan lisensi Remotion](https://www.remotion.dev/license).

Generator menulis suara tiap adegan, 9 efek suara, termasuk geraman sintetis, drone dan grain, serta `public/audio/timeline.json` dan `src/data/timeline.json`. Komposisi mengikuti timeline hasil generator, sehingga durasi berubah bila durasi suara berubah. Countdown terakhir diberi ruang ekstra agar terbaca; tidak memotong VO untuk memaksakan target 55 detik. Semua aset visual berupa bentuk/SVG dan noise sintetis; font disediakan secara lokal oleh paket npm, bukan dimuat dari web saat render.

## Sinkronisasi dan batasan

Subtitel mengikuti `WordBoundary` dari Edge TTS; jika kosong/tidak valid generator memakai estimasi proporsional berdasarkan durasi ffprobe dan menandainya `estimated` pada timeline. Keduanya tidak menjamin sinkronisasi 100%; periksa final secara visual dan audio. Cuplikan menggunakan grafik motion design 2D, bukan rekaman orang/film, dan berisi kilatan/glitch. Pilihan output, kualitas, dan kecepatan tergantung hardware. `npm test` menguji pembuatan timing, WAV dan PNG sintetis; uji video tetap dibutuhkan setelah render.

## Hasil render

`download/face-id-gagal.mp4` adalah render contoh, 1080×1920, 30 fps, H.264/AAC dan sekitar 74 detik. Durasi melampaui target ±55 detik karena naskah dibacakan utuh pada tempo yang diminta. Efek geraman disintesis, bukan rekaman anjing. CI memeriksa format, durasi, dan keberadaan audio; pemeriksaan tersebut tidak menjamin sinkronisasi atau kualitas artistik di seluruh video. Aset yang dipakai render disertakan supaya proyek bisa dipratinjau tanpa membuat ulang suara; generator hanya diperlukan untuk regenerasi.
