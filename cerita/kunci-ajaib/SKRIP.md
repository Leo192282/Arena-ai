# Kunci Ajaib Kantin 🗝️
**Cerita 3D toon · 9:16 · ±93 detik**

## Naskah & suara

| # | Waktu | Pembicara | Suara | Dialog |
|---|-------|-----------|-------|--------|
| 1 | 0:00 | Narator (gaya Prabowo) | `voice-00` | Halo teman-teman, apa kabar? Ketemu lagi sama gua. Hari ini ada cerita seru banget buat kalian. Judulnya: **Kunci Ajaib Kantin**! Siapin hati kalian, kita mulai ya! |
| 2 | 0:13 | Narator | `voice-00` | Pagi di kelas, Rio nemu kunci berkilau di kolong meja. Ada tulisan kantin di kuncinya. |
| 3 | 0:20 | **Rio** (anak SMA) | `voice-01` | Eh, kunci apa nih? Kok ada tulisan kantin-nya? Vina, sini lihat dong! |
| 4 | 0:27 | **Vina** (cewek SMA) | `voice-02` | Wih, keren! Coba lihat dong! |
| 5 | 0:30 | Narator | `voice-00` | Bel istirahat bunyi! Rio dan Vina lari ke halaman. Eh, kuncinya tiba-tiba memanas. Angin kencang, daun-daun beterbangan. Kunci itu nunjukin arah ke kantin! Ayo, ikutin! |
| 6 | 0:44 | Narator | `voice-00` | Di kantin, kuncinya cocok buat buka lemari rahasia di belakang meja Bu Kantin. |
| 7 | 0:50 | **Bu Kantin** (ibu-ibu) | `voice-03` | Nah, gitu dong, murid jujur itu dapat hadiah. Sini, Bu buka lemari rahasianya! |
| 8 | 0:58 | Narator | `voice-00` | Trrrr, lemari kebuka! Isinya es cokelat gratis! Rio dan Vina seneng banget! |
| 9 | 1:06 | **Vina** | `voice-02` | Wih, banyak banget! Makasih, Bu! |
| 10 | 1:11 | Narator | `voice-00` | Gimana, seru kan? Sekarang gua mau tanya. Menurut kalian, apa isi lemari rahasia berikutnya? Tulis di kolom komentar ya! Jangan lupa like dan subscribe, biar kita lanjut ke cerita seru berikutnya. **Spoiler: kunci kedua bakal bikin kantin heboh lagi.** Ditunggu ya! |

## Adegan (3 set 3D)

1. **Kelas SMA Harapan Bangsa** — papan tulis "Bahasa Indonesia / Senin", jam, bendera; Rio membungkuk memungut kunci emas di kolong meja, Vina menonton; murid lain menulis.
2. **Halaman sekolah** — gedung beratap genteng, papan nama sekolah, bendera merah-putih, pohon & daun beterbangan (fisika angin); Rio & Vina berlari, kunci menyala oranye "memanas".
3. **Kantin Bu Sari** — papan menu, rak jajanan, lampu gantung, lemari kayu berlabel **RAHASIA**; pintu dibuka → rak penuh es cokelat; Bu Kantin (celemek KANTIN) menunjuk lemari, Rio & Vina kagum.

## Suara & efek

- **VO 4 karakter** (narator, Rio, Vina, Bu Kantin) — masing-masing suara beda, bahasa Indonesia.
- **SFX** (dibuat sendiri via `tools/bikin_sfx.py`, numpy): bel sekolah, whoosh transisi, angin, rumble kunci memanas, unlock, trrr pintu, chime, sparkle, pop, blip.
- **Kamera sinematik** — 3D: sudut & lensa per shot; 2D: Ken Burns zoom/pan + handheld jitter + vignette + letterbox.
- **Lip-flap** — mulut buka/tutup tiap 3 frame saat Rio, Vina, Bu Kantin bicara.
- **Overlay** — judul "KUNCI AJAIB KANTIN" (spring), nama tokoh (chip warna), ajakan LIKE/SUBSCRIBE/KOMENTAR di outro.

## Struktur folder

```
cerita/kunci-ajaib/
├─ audio/                  VO mentah per klip (mp3)
├─ SKRIP.md                naskah ini
├─ tools/bikin_sfx.py      generator SFX (numpy)
├─ kunci-ajaib-final.mp4   ← HASIL AKHIR
└─ film/
   ├─ src/Film.jsx         timeline + overlay + audio
   ├─ src/sets/kelas.jsx   set 3D kelas (6 varian pose)
   ├─ src/sets/sekolah.jsx set 3D halaman (3 varian)
   ├─ src/sets/kantin.jsx  set 3D kantin (6 varian)
   ├─ src/gen/             salinan mesin karakter skill 3d-by-geng-iki
   └─ public/shots/        still 3D sinematik (1080×1920)
```

## Cara render ulang

```bash
cd cerita/kunci-ajaib/film
export LD_LIBRARY_PATH=/tmp/arena-chromium-libs/lib
npx remotion render src/Film.jsx Film ../kunci-ajaib-final.mp4 \
  --gl=swangle --concurrency=1 --timeout=240000 --browser-executable=/tmp/chromium
```
