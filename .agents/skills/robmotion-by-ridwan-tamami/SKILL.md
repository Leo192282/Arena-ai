---
name: robmotion-by-ridwan-tamami
description: Pembuat video cerita 3D vertikal 9:16 bergaya "game showcase" avatar balok plastik (MP4 H.264+AAC, pratinjau 540x960@30, final 1080x1920@60) dari VOICEOVER, dengan Remotion + React Three Fiber. Avatar balok dengan wajah stiker yang berganti ekspresi, set 3D yang dibangun per cerita (tembok kota, istana, pelabuhan, bukit, interior), kerumunan bersorak, bendera berkibar, meriam + asap + puing, percikan air, kilau emas, kamera potong-keras dengan goyang handheld, punch-in zoom di kata penting, low-angle, aerial, over-the-shoulder, caption kuning satu kata sinkron VO. Gunakan setiap kali user ingin video gaya Roblox/game avatar balok, video sejarah/kisah/tokoh dengan karakter blocky 3D, "kayak video showcase game", "robmotion", atau melampirkan VO untuk dijadikan film avatar balok, meskipun tidak menyebut nama skill ini. Seluruh komunikasi dengan user memakai Bahasa Indonesia.
---

# RobMotion by Ridwan Tamami

Film pendek 3D vertikal bergaya cuplikan game avatar balok: tokoh plastik berwajah stiker beraksi di
dunia yang dibangun khusus untuk ceritanya, dipotong cepat mengikuti VO, dengan caption kuning satu kata.

`SKILL_DIR` = folder tempat file ini berada. Jangan pernah mengubah isi `SKILL_DIR`; catatan khusus
proyek ditulis di `NOTES.md` proyek.

## Cara bicara dengan user

- Bahasa Indonesia yang ramah dan sederhana. Jangan tampilkan perintah terminal, nama file internal, atau
  istilah teknis kecuali user bertanya.
- Satu pertanyaan per giliran, lewati yang sudah terjawab.
- Karakter, tempat, dan bendera **orisinal**: avatar balok generik, tanpa logo, nama, UI, atau aset game
  bermerek. Jika user minta "gaya Roblox", buat gaya avatar balok yang mirip nuansanya, bukan salinan aset.
- Tokoh suci yang tidak boleh digambarkan (mis. Nabi) divisualkan secara simbolik (cahaya, buku bersinar, kaligrafi abstrak).

## Alur kerja

1. **Brief singkat.** Tangkap: cerita/topik, VO (wajib — minta file audio), video referensi bila ada.
   Default: 9:16, durasi = panjang VO, cahaya siang cerah. Rangkum dalam 3–4 baris, minta satu konfirmasi.
2. **Siapkan proyek** (minta izin dulu; pemasangan pertama mengunduh ±400 MB paket + ±170 MB Chrome headless):
   `node SKILL_DIR/new-project.mjs <folder> [--with-example]` → `npm install` → `npm run check-env` →
   `npm run smoke`, lalu **lihat** `out/smoke/_sheet.jpg`. Jangan menjanjikan render sebelum still smoke benar.
   Tanpa GPU: set env `GL=swangle` (sangat lambat — beri tahu user sekali).
3. **VO.** Salin ke `public/audio/`. Ukur durasi (`ffprobe`) dan jeda (`silencedetect`). Transkripsi per kata:
   `python -I scripts/transcribe.py public/audio/<vo> src/films/<id>/words.json medium id`.
   Bandingkan dengan naskah; betulkan salah dengar lewat peta `fix` di `makeCaptions`.
4. **Arahkan.** Baca [references/gaya-visual.md](references/gaya-visual.md). Tulis daftar shot per frasa VO
   (potongan tiap 1,2–3,5 dtk, dicatat dalam detik VO), daftar pemeran, set, dan momen efek.
5. **Bangun.** Baca [references/membangun-film.md](references/membangun-film.md). Buat
   `src/films/<id>/` (sets, shots, captions, film.ts), daftarkan di `src/Root.tsx`. Pelajari film contoh
   `src/films/konstantinopel/` (bila disalin dengan `--with-example`) sebagai pola lengkap 45 shot.
6. **Cek still.** `npm run typecheck`, lalu `node scripts/stills.mjs <Id>Preview <detik,...> out/qa`
   di tengah setiap shot. Periksa memakai [references/qa-dan-masalah.md](references/qa-dan-masalah.md);
   perbaiki dan ulangi sampai semua shot lolos.
7. **Pratinjau.** `npx remotion render <Id>Preview out/preview.mp4` (VO ikut). Cek sinkron VO, lalu
   tunjukkan ke user dan minta persetujuan (biasanya ada 1–2 putaran revisi; sampaikan sekali saja).
8. **Final.** `npm run render:final -- --comp=<Id>Final --out=out/<id>_1080x1920_60fps.mp4 --vo=public/audio/<vo> --offset=<offset>`
   (opsional `--music=… --musicDb=-20`, `--sfx=…`). Jalankan dengan timeout panjang; bila terhenti,
   jalankan ulang perintah yang sama — segmen yang sudah jadi dilewati.
9. **Verifikasi & laporkan.** ffprobe (1080x1920, 60 fps, h264+aac), kenyaringan ±−14 LUFS,
   `silencedetect` membandingkan jeda VO asli vs hasil (selisih ≈ offset), dan ekstrak 4–6 frame dari MP4 lalu lihat.
   Laporkan jujur apa yang sudah dan belum dicek, beserta lokasi file.

## Aturan teknis wajib

- Semua animasi dihitung dari waktu (`T`, `tl`) — tidak ada `useFrame` untuk animasi, jam dinding, atau acak tanpa seed (`mulberry32`).
- Edit file kode dengan tool Edit/Write, bukan PowerShell `Set-Content` (merusak karakter UTF-8).
- Satu proyek per film; jangan salin cerita, pemeran, atau set film contoh ke film baru tanpa diubah.

## Lisensi

Kode di skill ini milik Ridwan Tamami. Remotion memakai lisensinya sendiri (gratis untuk perorangan dan
perusahaan kecil ≤ 3 karyawan; perusahaan lebih besar butuh lisensi perusahaan — cek remotion.dev/license).
three.js, React, R3F: MIT. Font Plus Jakarta Sans: SIL OFL 1.1 (`template/public/fonts/OFL-plus-jakarta-sans.txt`).
VO, musik, dan gambar dari user harus milik user atau berlisensi.
