# Voxel shorts

Dua komposisi Remotion/Three.js: **Jangan Bergerak, Steve!** (`StevePatung`) dan **Pulau Keju Raksasa** (`SteveCheese`). Animasi mengikuti frame, tanpa `useFrame`. Tekstur voxel, model, pencahayaan, karakter dan lingkungan dibuat secara prosedural. Ini interpretasi orisinal bergaya voxel, bukan aset resmi Minecraft.

## Penggunaan

Prasyarat: Node 22, Python 3.10+, FFmpeg/ffprobe, dan Chrome/Chromium. Edge TTS memerlukan internet; jika gagal, generator menghasilkan subtitle estimasi dan SFX/BGM tanpa narasi agar video tetap bisa dirender.

```bash
cd voxel-shorts
npm ci
python3 -m pip install -r requirements.txt
npm run generate:assets
npm run typecheck
npm run preview
npm run render:statue   # out/steve-patung.mp4
npm run render:cheese   # out/steve-cheese.mp4
```

`python3 scripts/generate_assets.py --no-tts` membuat versi offline tanpa narasi. Durasi dihitung dari audio sebenarnya, dengan waktu minimum per adegan; hasil dapat berbeda dari durasi sasaran. Timeline mencatat apakah timing memakai WordBoundary atau estimasi. Audio dan tekstur bersifat sintetis; efeknya bukan rekaman foley sesungguhnya. Render WebGL memerlukan Chrome dan dukungan ANGLE; kinerja sangat bergantung pada GPU/perangkat lunak. CI menyediakan pengujian preview dan render terpisah secara manual.
