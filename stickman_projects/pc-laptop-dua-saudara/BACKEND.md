# Backend 3D lokal — PC & LAPTOP: DUA SAUDARA

Backend yang dipakai: **Lite3D** dari skill `creative-aldi-stickman-animation`, dengan raster Canvas CPU **Skia**. Ini menjalankan scene graph 3D, perspektif, kamera, BSP/occlusion, karakter billboard, sprite, cahaya, dan transisi dari kode adegan yang sama. Bukan slideshow, bukan AI image/video generator, dan tidak memakai Chromium, WebGL, Blender, atau GPU. Sumber skill resmi: https://github.com/aldisansss/creative-aldi-stickman-animation (commit `9f9de33c990408090dd3972ced07b95a89e2dbc4`).

## Komponen

- `tools/render_local.mjs`: runtime Node yang memuat delapan adegan dan merender frame deterministik 1080×1920, 30 fps.
- `tools/canvas_node.mjs`: adapter Canvas 2D untuk Node; operasi gambar dibatch per frame.
- `tools/canvas_worker.py`: worker Python/Skia yang menggambar ke permukaan raster dan menyimpan JPEG/PNG.
- `tools/skia_gl_stubs.c` dan `tools/build_skia_raster.sh`: shim lokal untuk wheel Linux Skia yang menautkan EGL/GL walaupun hanya API raster CPU yang dipakai. Tidak menginstal driver GPU atau mengubah sistem.
- `tools/build_ffmpeg.sh`: membangun FFmpeg/FFprobe lokal dari sumber resmi FFmpeg dan OpenH264, tanpa apt/Chromium.
- `tools/encode_local.py`: menyatukan frame dan narasi menjadi MP4 H.264/AAC.
- `tools/qc_local.py`: QC frame, audio, caption, identitas Leo, dan contact sheet.

## Menjalankan

Dari root repository:

```bash
python -m venv stickman_projects/pc-laptop-dua-saudara/.venv
stickman_projects/pc-laptop-dua-saudara/.venv/bin/python -m pip install -r stickman_projects/pc-laptop-dua-saudara/requirements.txt
stickman_projects/pc-laptop-dua-saudara/tools/build_ffmpeg.sh
node stickman_projects/pc-laptop-dua-saudara/tools/test_canvas.mjs
node stickman_projects/pc-laptop-dua-saudara/tools/render_local.mjs --scene s02 --time 8 --width 540 --height 960 --format png --out /tmp/s02.png
node stickman_projects/pc-laptop-dua-saudara/tools/render_local.mjs --all
stickman_projects/pc-laptop-dua-saudara/.venv/bin/python stickman_projects/pc-laptop-dua-saudara/tools/encode_local.py
stickman_projects/pc-laptop-dua-saudara/.venv/bin/python stickman_projects/pc-laptop-dua-saudara/tools/qc_local.py --video stickman_projects/pc-laptop-dua-saudara/exports/PC_LAPTOP_DUA_SAUDARA_v1.mp4
```

`render_local.mjs` bisa dilanjutkan tanpa mengulang frame yang sudah ada; gunakan `--start`, `--end`, atau `--force` bila diperlukan. `timeline.json` dan `storyboard.json` memilih `lite` secara eksplisit. Timing kata tetap estimasi energi, bukan ASR.
