# Misi Sepatu Mentega

Video vertikal Remotion + React Three Fiber/Three.js. Semua karakter, lingkungan, tekstur piksel, bump map, efek dan audio latar dibuat secara prosedural; tidak memakai model/gambar/HDR eksternal. Animasi dan kamera bergantung pada frame Remotion, tanpa `useFrame`.

## Instalasi & penggunaan

Prasyarat: Node.js 22+, Python 3.10+, FFmpeg/ffprobe dan Chrome. Instalasi paket dan Edge TTS memerlukan internet; model, tekstur dan SFX tidak diunduh. Suara yang dikonfigurasi `id-ID-ArdiNeural`, rate `+1%`, pitch `+0Hz`.

```bash
cd misi-sepatu-mentega
npm ci
python3 -m pip install -r requirements.txt
npm run generate:assets
npx tsc --noEmit
npm run preview
npm run render
```

Output `out/misi-sepatu-mentega.mp4`. Bila Edge TTS gagal, generator tetap membuat timeline dan efek, tetapi adegan yang gagal **tidak memiliki narasi** dan menggunakan timing estimasi. `python3 scripts/generate_assets.py --no-tts` membuat versi offline tanpa narasi. Jika ffprobe tidak tersedia, durasi diestimasi; tersedia peringatan melalui `timingSource` pada JSON.

Durasi dihitung dari narasi penuh dan jeda, minimal 2160 frame. Target 72–85 detik tidak dipaksakan jika bacaan utuh lebih panjang; scene bersin memiliki tail tambahan untuk aksi meluncur. Timing WordBoundary tidak menjamin kesesuaian auditori sempurna.

Konfigurasi default memakai `Config.setChromiumOpenGlRenderer('angle')`. Pada Linux tanpa GPU bisa coba `--gl=swiftshader` atau `--gl=swangle` (SwiftShader di atas ANGLE), misalnya `npm run render -- --gl=swangle --concurrency=2`. Render 3D software pada 1080×1920 dapat memakan waktu lama. Kesesuaian dengan lisensi Remotion berlaku: https://www.remotion.dev/license.

## Frame uji

Tiga frame hasil `remotion still` tersedia di `previews/test-1-intro.png`, `previews/test-2-butter.png`, dan `previews/test-3-twist.png` (pratinjau 540×960). Uji visual tersebut adalah sampel, bukan bukti semua frame atau campuran suara sudah sempurna. Versi aset Ardi yang disertakan menghasilkan timeline 3394 frame (113,13 detik): lebih lama dari sasaran 72–85 detik karena naskah tidak dipotong.
