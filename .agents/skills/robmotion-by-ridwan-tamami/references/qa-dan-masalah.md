# QA still & masalah umum

## Daftar periksa per shot (lihat still di tengah shot)
- Tokoh utama utuh di frame 9:16 (kepala tidak terpotong, caption tidak menutupi wajah — wajah di atas 60 % tinggi).
- Tidak ada benda di depan kamera yang menutupi subjek (tiang bendera, pohon, tenda, tembok).
- Kamera tidak di bawah tanah/air (cek dengan fungsi tinggi medan).
- Tokoh menghadap ke arah yang benar (yaw) dan berdiri di lantai, bukan melayang/tenggelam.
- Kerumunan di belakang tokoh utama, bukan di depan.
- Interior tidak terlalu terang: lampu titik ≤ 20, glow ≤ 1, exposure 0,9.
- Efek terlihat pada detik yang benar (render still tepat di momen kata).
- Wajah tidak tertutup pose (think/point kadang menutupi; ubah pose atau sudut).
- Topi/sorban putih tidak "terbakar" (kurangi exposure shot `exposure: 0.92`).

## Sinkron VO
`ffmpeg -i <hasil.mp4> -af silencedetect=n=-35dB:d=0.25 -f null -` lalu bandingkan dengan VO asli:
akhir jeda hasil − akhir jeda asli ≈ `offset` (toleransi ±1 frame).

## Masalah yang pernah terjadi & solusinya
| Gejala | Penyebab | Solusi |
|---|---|---|
| faster-whisper error `metadata_errors` | PyAV tidak cocok | `transcribe.py` sudah membaca audio via ffmpeg |
| Komentar/teks jadi karakter aneh | Edit dengan PowerShell Set-Content | Selalu pakai Edit/Write |
| Frame hitam total | NaN dari shader | Sudah dijaga `SafeShader`; cek shader buatan sendiri |
| Render gagal sekali (makeError) | file terkunci / sementara | jalankan ulang; render-final melanjutkan segmen |
| Bayangan hilang di shot aerial | shadow box terlalu kecil | perbesar `shadow` di ShotDef |
| Air/efek transparan menghilangkan objek | depthWrite | material efek `transparent`, `depthWrite: false`, di `FX_LAYER` |
| Render sangat lambat | tanpa GPU | `GL=swangle` (lambat) atau pakai komputer ber-GPU |

## Waktu render (patokan GPU laptop)
Pratinjau 540×960@30: ±2,5 dtk per detik film. Final 1080×1920@60: ±20 dtk per detik film.
