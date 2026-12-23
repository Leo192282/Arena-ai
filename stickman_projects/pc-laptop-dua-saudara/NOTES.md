# PC & LAPTOP: DUA SAUDARA

## Produksi

- Format: vertikal 9:16, 1080p, 30 fps, MP4.
- Target: 185–205 detik; audio narasi menjadi sumber durasi akhir.
- Skill: `creative-aldi-stickman-animation`; semua visual dibangun dengan kode, tanpa AI image/video generator.
- Voice-over: suara Leo yang dipilih pengguna, bahasa Indonesia, 10 bagian TTS; hanya jeda/hening yang dirapikan, tanpa time-stretch atau perubahan pitch. Durasi final audio: 190,767 detik (5.723 frame pada 30 fps). `audio/narration.wav` tetap murni; `audio/final_mix.wav` menambahkan pad/chime prosedural orisinal sekitar 30 dB di bawah narasi, tanpa aset berhak cipta.
- Naskah final: `script.txt`, kata dan angka sejarah sesuai naskah pengguna. Bentuk fonetik hanya dipakai pada input TTS: ENIAC → E-ni-ak; Dynabook → Di-na-buk; Osborne → Oz-born; Moggridge → Mog-ridj.
- Timing kata: perkiraan dari energi audio/jeda (`energy-pauses`); batas chunk dan adegan diketahui dari audio yang dibuat. Bukan transkrip ASR yang diklaim akurat. File: `transcript.json` dan `words.json`.
- Backend final: `lite` (Lite3D software 3D + raster Canvas Skia CPU), tanpa Chromium/WebGL/Blender. Scene graph, perspektif, kamera, BSP, karakter, dan transisi memakai engine skill yang sama; adapter lokal ada di `tools/canvas_node.mjs` dan `tools/canvas_worker.py`.
- FFmpeg/FFprobe lokal dibangun dari sumber resmi FFmpeg n8.1.4 dan OpenH264 v2.7.0; encoder H.264 dan AAC sudah diuji pada MP4 uji 1080×1920, 30 fps. Build script: `tools/build_ffmpeg.sh`.
- Preview wajib sebelum render penuh: ENIAC (s02), komponen dua layar (s06), PC vs laptop (s07). Preview PNG/GIF di `previews/` dibuat dengan kode Pillow sebagai storyboard, bukan render engine 3D; pengguna menyetujui preview.
- Backend 3D lolos uji Canvas, delapan adegan, dan sampel 1080×1920. Render penuh selesai: 5.723 frame JPEG di `render/local/1080x1920/`. MP4 final: `exports/PC_LAPTOP_DUA_SAUDARA_v1.mp4`; QC penuh lulus: 0 frame hilang, 0 hitam, 0 runtunan diam >1 detik, 0 kesalahan frame, 32 caption (maksimal tiga kata), dan audio sinkron. Laporan: `qc/report.json` dan `qc/contact_sheet.jpg`.

## Identitas terkunci

- LEO: stickman remaja, garis hitam, hoodie oranye, kacamata bulat hitam, tas selempang biru, sepatu putih; selalu pemandu/narator.
- DEK: menara abu-abu gelap dengan LED cyan, monitor 24 inci biru muda, keyboard/mouse hitam, kabel, selalu di meja.
- LAP: putih keperakan, layar lipat, garis biru muda di tepi, stiker bulat kuning kecil di sudut kanan bodi, tanpa kabel daya.
- BUKU WAKTU: cokelat, milik Leo, gambar hidup, garis cahaya biru sebagai transisi.
- Tokoh sejarah: John Mauchly; J. Presper Eckert; enam programmer perempuan ENIAC; Federico Faggin; Ted Hoff; Stanley Mazor; Masatoshi Shima; Bill Lowe; Don Estridge; Alan Kay; Adam Osborne; Bill Moggridge. Tidak ada dialog rekaan.

## Catatan visual

- Caption maksimal tiga kata; `PC JADI NAMA UMUM` dibagi menjadi `PC JADI` dan `NAMA UMUM` agar sesuai batas.
- Label nama dan tahun tetap terbaca; caption tidak menutupi wajah, tas, kacamata, atau objek utama.
- Aksi kunci disinkronkan ke kata: 1945, 1971, 4004, 1981, 1982, arsitekturnya terbuka, layar lipat, SSD, upgrade terbatas, bukan saingan.
- S02: transisi garis biru Buku Waktu; ENIAC lemari besar dengan lampu berkedip, sepia.
- S06: panel kiri/kanan; tiap komponen muncul berpasangan; HDD berubah menjadi SSD.
- S07: panel hijau untuk kelebihan, merah untuk kekurangan; Leo di tengah; Dek dan Lap saling menoleh di akhir.
