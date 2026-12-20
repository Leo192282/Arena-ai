# Gaya visual RobMotion

Tujuan: terasa seperti cuplikan sinematik dari game avatar balok — terang, plastik, lucu, tapi dipotong
seperti trailer. Semua angka di bawah adalah nilai yang sudah terbukti di film contoh.

## Tokoh
- Avatar balok: badan 2×2×1, lengan & kaki 1×2×1, kepala "kaleng" bulat (`HEAD`), wajah stiker datar.
- Ekspresi berganti tepat di kata VO yang relevan (`exprAt(T, [[detik, "smile"], ...])`):
  neutral, smile, grin, shock, determined, angry, cry, calm, worried, smug, think.
- Pakaian = warna blok + aksen (sash, trim, jubah, jubah panjang, topi). Topi tersedia: turbanBig, turban,
  turbanKid, turbanUlama, bork, helmet, fez, none (+ `hair`, `beard`, `cape`).
- Pose selalu hidup: idle bernapas, walk/run berayun, cheer melompat, point, explain, think, shocked, laugh,
  pull, holdFlag/raiseFlag, sit/sitExplain, fire. Tokoh utama ≥ 1 perubahan pose atau ekspresi per shot.

## Dunia
- Material plastik (kekasaran 0,5) + tekstur prosedural bergaya balok: cobble, stone, planks, tiles,
  carpet, grass, sand, roof, plaster. Air dengan normal map bergerak.
- Set dibangun dari komponen (`parts.tsx`): Ground, Water, Wall, Tower, Dome, Minaret, House, District,
  Tent, Tree, Ship, Cannon, Chain, Room, Carpet, Book, Shelf, Flag/FlagCloth.
- Kota terasa ramai: District berisi rumah acak (seed), bendera berkibar, pohon, kerumunan (`Army`).

## Cahaya (look)
| look | Pakai untuk |
|---|---|
| `day` | default: langit biru cerah, matahari tinggi, bayangan tegas |
| `golden` | kemenangan, kenangan, kota indah |
| `dusk` | akhir hidup, refleksi, ketegangan sore |
| `night` | rahasia, serangan malam |
| `interior` | ruangan: lampu hangat, tanpa kubah langit, bloom rendah |
Grading: saturasi 1,08, kontras lembut, vinyet 0,2, bloom 0,12 (interior 0,05).

## Kamera (bahasa trailer)
- **Potongan keras** setiap 1,2–3,5 detik, tepat di awal frasa VO. Tidak ada transisi geser/fade di tengah film
  (fade hitam hanya di awal 0,15 dtk dan akhir 0,6 dtk).
- **Gerak pelan setiap shot**: push-in / pull-out / orbit kecil dari `p[0]` ke `p[1]` (ease io).
- **Goyang handheld** di semua shot (`shake` 1; 2–2,5 untuk ledakan/aksi; 0,5 untuk adegan tenang).
- **Punch-in**: zoom cepat 10–20 % pada kata penting (angka, nama, kata emosi) — 1 per shot maksimal.
- Ragam sudut wajib dalam satu film: close-up wajah, low-angle dramatis ke tembok/menara, aerial wide,
  over-the-shoulder ke kerumunan/musuh, wide set, insert benda (peta, buku, meriam), reaksi tokoh lawan.
- Pola emosi: hook kuat 0–3 dtk (close-up + punch-in), lalu bergantian wide ↔ close; klimaks = efek besar
  (ledakan, tembok runtuh, bendera naik), penutup = pull-back pelan dari wajah tokoh ke dunia.

## Caption
- Satu kata per layar, kuning `#ffd21f`, Plus Jakarta Sans 800, 92 px (di kanvas 1080), garis tepi gelap
  14 px, bayangan jatuh, posisi 69 % tinggi layar, animasi pop 0,12 dtk.
- Kata ditahan sampai kata berikut (maks. +0,35 dtk setelah selesai diucapkan); hilang saat jeda panjang.
- Tanda baca ujung dibuang; ejaan dibetulkan sesuai naskah.

## Efek
- `Blast`: kilatan moncong + lampu oranye + asap balok yang mengembang.
- `Ball`: peluru melengkung. `Impact`: pecahan batu + debu. `Splash`: percikan air.
- `Sparkles`: kilau emas melayang (keajaiban, ilmu, kemenangan).
- Efek bercahaya diletakkan di `FX_LAYER` agar tidak merusak AO/DOF.

## Audio
- VO wajib. Musik & SFX opsional (orisinal/berlisensi). Master −14 LUFS, true peak di bawah −1 dBTP.
