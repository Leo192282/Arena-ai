# GDX-Toolbox v2.0 — GAMEDEV-X

Toolkit Python **tanpa dependensi eksternal** untuk:

1. **Membongkar** file game: **APK**, **XAPK**, **zip**, dan **EXE** (PE32/PE32+)
2. **Memasang patch cheat** ke file game tersebut lewat **profil JSON** per game
   (pola byte, string, nilai numerik, penyisipan file)
3. **Memasang ulang (pack)** hasil bongkaran menjadi APK/XAPK yang siap di-sign

> **Ruang lingkup:** tool ini bekerja **offline / statis** (mengubah file di disk).
> Gunakan untuk game **single-player, offline, atau privat-mu sendiri**.
> Game online dengan validasi server tidak bisa di-patch dari sisi klien, dan
> penggunaan cheat di server publik melanggar ToS.

---

## Fitur

| Kemampuan | Detail |
|---|---|
| `unpack` APK/XAPK/zip | Ekstrak semua entry + metadata (`.gdx_info.json`), anti zip-slip |
| `unpack` EXE | Dump section `.bin`, import/export, overlay, `pe_info.json` |
| `inspect` | Ringkasan struktur: header PE, section, DLL import / struktur zip |
| `strings` | Ekstrak string ASCII/UTF-16 dengan offset (cari kandidat cheat code) |
| `profile-init` | Autogenerate kerangka profil + kandidat string dari file game |
| `apply` | Pasang patch: **pattern** (wildcard `??`), **string**, **value**, **entry** |
| `verify` | Cek status patch tanpa mengubah file (idempoten, aman diulang) |
| `pack` | Re-zip folder hasil bongkaran, kompresi per-entry dipertahankan |
| Backup | Otomatis buat `<file>.bak` sekali sebelum modifikasi |

Semua patch bersifat **in-place & idempoten**: apply dua kali tidak merusak,
file asli selalu di-backup.

---

## Persyaratan

- **Python 3.9+** (satu-satunya syarat — stdlib saja, `pip install` tidak wajib)
- Opsional untuk build EXE: `pyinstaller` (otomatis di-install oleh script build)
- Opsional untuk signing APK: Android SDK build-tools (`zipalign`, `apksigner`)

### EXE Windows (native, tanpa Python)

**`dist/GDX-Toolbox.exe`** — build native C (383 KB, satu file, x64).
Cukup unduh dan jalankan; tidak butuh Python terpasang.

```bat
GDX-Toolbox.exe unpack game.apk
GDX-Toolbox.exe apply game.exe --profile game.cheats.json
```

Build ulang dari source (opsional, butuh [Zig](https://ziglang.org) atau MinGW):

```bash
cd gdx-toolbox/native
make windows        # -> ../dist/GDX-Toolbox.exe   (cross-compile via zig)
make                # -> gdx (biner Linux, untuk test)
make test           # -> suite test native
```

Sumber native: `native/` (C11 + miniz + cJSON, sudah termasuk di `native/deps/`).

### Build EXE via PyInstaller (alternatif, butuh Python)

```bat
cd gdx-toolbox
build_exe.bat       # -> dist\GDX-Toolbox.exe (one-file, bundel Python)
```

### Build biner PyInstaller (Linux/macOS)

```bash
cd gdx-toolbox
bash build_exe.sh      # -> dist/GDX-Toolbox
```

---

## Perintah

```
python3 gdx.py unpack <file> [-o DIR]        # bongkar apk/xapk/zip/exe
python3 gdx.py pack <dir> -o OUT             # pasang ulang jadi .apk/.xapk/.zip
python3 gdx.py inspect <file>                # lihat struktur
python3 gdx.py strings <file> [--entry E] [--min N] [--enc both]
python3 gdx.py profile-init <file> [-o P.json] [--name NAMA]
python3 gdx.py apply <file> --profile P.json [--out FILE] [--no-backup]
python3 gdx.py verify <file> --profile P.json
python3 gdx.py version
```

---

## Workflow 1 — Mod EXE (PC)

```bash
# 1. Kenali filenya
python3 gdx.py inspect game.exe
python3 gdx.py strings game.exe --min 6          # cari string kandidat

# 2. Buat profil, lalu edit (isi find/replace/offset asli)
python3 gdx.py profile-init game.exe -o game.cheats.json

# 3. Pasang cheat (file asli otomatis di-backup: game.exe.bak)
python3 gdx.py apply game.exe --profile game.cheats.json

# 4. Cek hasil kapan saja
python3 gdx.py verify game.exe --profile game.cheats.json
```

Untuk offset angka (mis. koin/nyawa), cari nilainya dulu pakai **Cheat Engine**
(Value Type: 4 Bytes, cari 100 → ubah jadi 999999 → address muncul), lalu
konversi ke offset file dengan `section+ofs` (mis. `.text+0x1A30`) atau pakai
`python3 gdx.py unpack game.exe` lalu lihat `pe_info.json` (section `rawptr`).

## Workflow 2 — Mod APK (Android)

```bash
# 1. Bongkar
python3 gdx.py unpack game.apk -o game_out
#    (atau lewat satu langkah: profile-init + apply langsung ke game.apk)

# 2. Kenali isi & buat profil
python3 gdx.py inspect game.apk
python3 gdx.py strings game.apk --entry classes.dex
python3 gdx.py profile-init game.apk -o game.cheats.json

# 3. Pasang cheat langsung ke APK (atau edit profile lalu apply)
python3 gdx.py apply game.apk --profile game.cheats.json

# 4. Verifikasi + hasilkan file final
python3 gdx.py verify game.apk --profile game.cheats.json
```

### Wajib: sign ulang setelah modifikasi

Signature APK (v1/v2/v3) **akan rusak** setelah file diubah. Tanpa sign ulang,
install akan gagal (`INSTALL_PARSE_FAILED_NO_CERTIFICATES`).

```bash
# Opsi A: Android SDK build-tools (butuh keystore)
keytool -genkey -v -keystore my.keystore -alias mykey -keyalg RSA -keysize 2048 -validity 10000
zipalign -p 4 game.apk game_aligned.apk
apksigner sign --ks my.keystore --out game_final.apk game_aligned.apk
apksigner verify game_final.apk

# Opsi B: debug keystore bawaan Android Studio (Windows)
#   %USERPROFILE%\.android\debug.keystore (pass: android)
# Opsi C: uber-apk-signer (satu file jar, auto self-sign)
#   java -jar uber-apk-signer.jar -a game.apk
```

> Game yang memakai **Play Integrity / SafetyNet / signature check server**
> akan menolak APK hasil mod. Itu di luar jangkauan tool ini.

### Workflow XAPK

```bash
python3 gdx.py unpack game.xapk -o xapk_out      # apk di dalam dibongkar ke __apks__/
# ... edit / apply profil pada xapk_out/base.apk (atau apk hasil __apks__) ...
python3 gdx.py pack xapk_out -o game_modded.xapk # __apks__/ otomatis tidak ikut
```

Catatan: `apply` menolak XAPK langsung — selalu bongkar dulu, patch APK di
dalamnya, lalu pack ulang (folder `__apks__/` hanya hasil bacaan, tidak ikut
masuk ke arsip hasil pack).

---

## Format Profil Cheat (JSON)

```json
{
  "name": "Nama Game",
  "target": "exe | apk",
  "instructions": "catatan bebas",
  "patches": [
    {
      "id": "unlimited_ammo",
      "type": "pattern",
      "enabled": true,
      "description": "sub amunisi -> add amunisi",
      "find": "8B 45 08 83 E8 01 89 45 08",
      "replace": "8B 45 08 83 C0 63 89 45 08",
      "occurrence": 0
    }
  ]
}
```

### Tipe patch

| `type` | Field wajib | Fungsi |
|---|---|---|
| `pattern` | `find`, `replace`, (`file` bila APK) | Ganti rangkaian byte. `??` = wildcard. `occurrence`: indeks 0-based atau `"all"`. Byte `??` di `replace` mempertahankan byte asli. |
| `string` | `find`, `replace`, (`file`), opsional `encoding` | Ganti string ASCII/UTF-16LE. **Panjang wajib sama** (patch in-place aman). |
| `value` | `offset`, `value`, opsional `width`/`endian` | Tulis integer (1/2/4/8 byte). Offset: absolut `0x400` atau section `.text+0x123` (EXE saja). |
| `entry` | `file`, `source` | Sisipkan/ganti 1 file di dalam APK dari payload relatif terhadap file profil. |

Field lain: `enabled` (default `true`), `id`, `description` (bebas).

Contoh lengkap siap pakai: [`profiles/example_pc.json`](profiles/example_pc.json)
dan [`profiles/example_android.json`](profiles/example_android.json)
(semua patch default `enabled: false` — nyalakan setelah disesuaikan).

### Kode status hasil `apply` / `verify`

| Kode | Arti |
|---|---|
| `TERPASANG` / `APPLIED` | Berhasil dipasang (atau sudah terpasang saat verify) |
| `SUDAH ADA` / `ALREADY` | Sudah pernah dipasang — tidak diubah lagi |
| `BELUM` / `NOT_APPLIED` | File masih versi asli (verify) |
| `POLA TIDAK DITEMUKAN` | `find` tidak ada di file — pola salah/sudah beda versi |
| `TARGET TIDAK ADA` / `TIDAK ADA` | Entry `file` tidak ada di APK |
| `DILEWATI` | `enabled: false` |
| `GAGAL` | Definisi patch tidak valid (lihat detail) |

---

## Tips mencari pola & offset cheat

1. **String** — `strings` command: nilai cheat code, flag "locked", nama senjata,
   dll. Tampil dengan offset persis.
2. **Byte code** — bedakan dulu arsitektur (`inspect` EXE: x86/x64/ARM;
   APK: lihat folder `lib/` = `armeabi-v7a`/`arm64-v8a`).
   - PC: `objdump -d game.exe | grep -A3 "sub.*0x1"` atau buka di IDA/Ghidra.
   - Android native: cari fungsi logika di `lib*.so` (biasanya `libnative.so`,
     `libil2cpp.so` — bagian il2cpp butuh metadata dump, di luar scope tool ini).
3. **Nilai numerik** — Cheat Engine (PC) / GameGuardian (Android, mode debug
   offline) untuk menemukan alamat; konversi ke offset file lihat Workflow 1.
4. **Selalu pakai `verify`** sebelum menganggap patch berhasil, dan test di
   mode offline dulu.

---

## Troubleshooting

| Gejala | Penyebab / solusi |
|---|---|
| `pola find tidak ditemukan` | Pola salah, file beda versi, atau patch sudah pernah diterapkan ke tempat lain — jalankan `verify`, cocokkan ulang pola dengan `strings`/disassembler |
| `panjang find != replace` | Token pola harus sama jumlahnya; string harus sama panjang |
| Install APK gagal `NO_CERTIFICATES` | Belum di-sign ulang — lihat langkah sign di Workflow 2 |
| Game crash setelah patch | Patch salah sasaran — restore: `copy game.exe.bak game.exe` / `copy game.apk.bak game.apk` |
| `entry tidak ada: lib/...` | Path salah — lihat struktur asli via `unpack` (wajib pakai `/` Unix) |
| `folder tujuan sudah ada & tidak kosong` | Pakai `-o` folder lain atau hapus folder lama |
| `XAPK: jalankan 'unpack' dulu` | Sengaja — lihat Workflow XAPK |
| Hasil pack tidak mau di-install | Selain signature: pastikan tidak ada file yang ter-exclude keliru (lihat aturan pack di bawah) |

**Aturan pack:** `.gdx_info.json`, folder `__apks__/`, dan file `*.bak`
otomatis **tidak** dimasukkan ke hasil pack.

---

## Struktur proyek

```
gdx-toolbox/
├── gdx.py                  # entry point CLI
├── gdxpkg/
│   ├── cli.py              # parser perintah & tampilan
│   ├── pe.py               # parser PE murni (header/section/import/export)
│   ├── archive.py          # unpack/pack/inspect apk, xapk, zip, exe
│   ├── patcher.py          # engine pattern/string/value/offset/strings
│   └── profiles.py         # load/apply/verify profil cheat
├── profiles/               # contoh profil siap edit
├── tests/test_toolbox.py   # 26 test (jalankan: python3 -m unittest discover -s tests)
├── build_exe.bat           # build GDX-Toolbox.exe (Windows)
└── build_exe.sh            # build biner (Linux/macOS)
```

## Verifikasi

```bash
cd gdx-toolbox
python3 -m unittest discover -s tests     # -> 26 tests, OK
```

Semua fitur di atas dijalankan end-to-end pada test & demo (unpack → apply →
verify → pack → cek ulang isi) sebelum tool ini dinyatakan berfungsi.
