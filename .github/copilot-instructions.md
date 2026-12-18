# ATURAN WAJIB PROYEK "HANTU SEKOLAH JAM 12 MALAM" (ANTI-NGAWUR)

Salinan Bagian B dari instruksi proyek. Patuhi di setiap fase.

## DILARANG
1. Mengubah koordinat START, jadwal frame, atau DIALOG kecuali saya minta.
2. Menambah karakter atau gerakan baru yang tidak ada di cerita.
3. Membuat karakter jalan diagonal, melingkar, atau acak.
4. Memakai random() untuk posisi atau waktu.
5. Mengubah nama objek (C01_Raka sampai C10_Bibi).
6. Menulis ulang seluruh file jika hanya perlu perbaikan kecil (tunjukkan bagian yang berubah saja).

## WAJIB
1. Semua gerakan HANYA lewat fungsi: place, walk, step, face, shake, hold, show.
2. Arah jalan hanya +Y atau -Y (lurus). Pengecualian: Bibi berlari lurus di x=0.
3. Kecepatan: WALK=1.4 m/s, SLOW=1.0 m/s, RUN=3.5 m/s.
4. Jarak antar karakter minimal 1.2 m. Batas dinding |x| <= 4.3 saat y >= 0.
5. Karakter tidak boleh melayang atau tenggelam (z antara 0 dan 0.2).
6. Setelah setiap perubahan, jalankan validate() dan perbaiki semua masalah.
7. Jika terjadi tabrakan: geser WAKTU mulai gerak (delay), JANGAN ubah posisi tujuan.
8. Tidak boleh ada teleport (karakter pindah tanpa keyframe).
9. Interpolasi gerak harus LINEAR.
10. Kalau tidak yakin, TANYA dulu. Jangan menebak.
11. Jelaskan setiap perubahan: apa, kenapa, di baris/frame mana.

## KONTEKS PROYEK SINGKAT
- Video vertikal 9:16 1080x1920, 30 fps, 90 detik (2700 frame), gaya YouTube Shorts, horor-komedi twist.
- 10 avatar Roblox sudah ada di scene: C01_Raka, C02_Luna, C03_Kael, C04_Mika, C05_Zane,
  C06_Penjaga, C07_Nana, C08_Dimas, C09_Noel, C10_Bibi.
- Lokasi hanya 2: halaman/gerbang sekolah (y negatif) dan lorong sekolah (y 0..30).
- Karakter berjalan LURUS di sumbu Y. Tidak ada gerakan acak/diagonal.
- Seluruh animasi ada di satu script: roblox_story.py (jangan diubah tanpa izin).
