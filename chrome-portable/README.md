# Chrome.exe (Portable Launcher)

**Bisa. Fungsinya tetap sama persis dengan Chrome** — karena yang dijalankan
tetap binary Chrome/Chromium aslinya. File `dist/Chrome.exe` di folder ini
adalah launcher portable (103 KB, Windows x64) yang:

1. Mencari `chrome.exe` asli, dengan urutan pencarian:
   - `<folder exe>\app\chrome.exe` → **mode portable**
   - `<folder exe>\chrome.exe` → mode portable
   - Chrome yang terinstall (`%LOCALAPPDATA%\Google\Chrome\...`,
     `%ProgramFiles%\Google\Chrome\...`) → **profil asli kamu tetap dipakai**
2. Meneruskan **semua argumen** apa adanya (URL, `--incognito`,
   `--profile-directory=...`, file yang didrag ke exe, dsb).
3. Di mode portable menambahkan `--user-data-dir=<folder exe>\User Data`,
   jadi history/bookmark/login/password tersimpan di folder yang sama dan
   ikut terbawa kalau foldernya dipindah (mis. ke flashdisk).

## Cara pakai

### Opsi A — pakai Chrome yang sudah terinstall (paling gampang)
Tidak perlu download apa-apa. Taruh `Chrome.exe` di mana saja
(desktop, taskbar, dll), double-click → Chrome kamu jalan seperti biasa,
dengan profil/history/ekstensi/sinkron akun yang sama.

> Kamu juga bisa rename `Chrome.exe` jadi apa saja, atau jadikan shortcut.
> Argumen tetap diteruskan, contoh: `Chrome.exe --incognito https://example.com`

### Opsi B — full portable (tanpa install, bisa dibawa ke mana-mana)
Download Chromium portable (~200 MB) sekali saja:

```bat
download-portable.bat
```

Script itu mengambil rilis portable terbaru
[ungoogled-chromium-windows](https://github.com/ungoogled-software/ungoogled-chromium-windows/releases/latest)
dari GitHub dan menaruhnya di folder `app\`. Setelah itu `Chrome.exe` jalan
tanpa perlu Chrome terinstall sama sekali.

Kenapa ungoogled-chromium? Google tidak merilis Chrome portable resmi —
hanya installer. ungoogled-chromium adalah Chromium tanpa layanan Google.
Kalau kamu lebih suka Chrome resmi Google, pakai Opsi A.

## Soal "satu file exe 200 MB"
Binary browser-nya sendiri ±200 MB, jadi tidak dimasukkan ke repo ini.
Kalau mau benar-benar jadi **satu file `.exe`** berisi browser + launcher,
bungkus folder hasil Opsi B dengan 7-Zip SFX atau IExpress (bawaannya
Windows):

```bat
:: contoh dengan IExpress (GUI) atau 7-Zip SFX:
7z a -sfx7z.sfx ChromePortable.exe app\ Chrome.exe User Data\
```

Hasilnya sekali klik langsung jalan. Folder `app\` + `User Data\` di repo
dengan sengaja di-`.gitignore` karena ukurannya besar per-rilis.

## Build ulang

```sh
# Linux/macOS/WSL (butuh zig: `pip install ziglang`, atau mingw-w64):
./build.sh

# Windows (butuh Zig, MinGW-w64, atau MSVC):
build.bat
```

Output: `dist/Chrome.exe` (PE32+, x64, GUI subsystem, ikon tertanam).

Source-nya di `src/launcher.c` (±250 baris). Ikon di `src/chrome.ico`
digambar ulang sederhana (bukan logo Google) — ganti file itu kalau mau
ikon lain, lalu build ulang.

## Catatan jujur / batasan

- **Ini bukan rebuild Chrome dari source.** Kode Chromium itu puluhan GB
  dan build-nya butuh mesin khusus berjam-jam/hari; juga tidak boleh
  memakai merek dagang "Google Chrome" untuk binary buatan sendiri.
  Yang dibuat di sini adalah cara resmi agar *Chrome aslinya* tetap jalan
  100% sama fungsinya, dibungkus satu exe launcher portable.
- Browser yang diunduh lewat Opsi B adalah **Chromium (ungoogled)**,
  bukan Google Chrome build resmi: jadi tidak ada sinkron akun Google
  bawaan dan tidak ada update otomatis dari Google — update = jalankan
  `download-portable.bat` lagi. Untuk Chrome resmi 100%, pakai Opsi A.
- `Chrome.exe` belum ditandatangani (unsigned), jadi Windows SmartScreen
  mungkin menampilkan peringatan "unknown publisher" saat pertama jalan.
  Itu normal untuk exe hasil build sendiri.
- Sudah diverifikasi sebagai PE Windows x64 yang valid (header, subsystem
  GUI, resource ikon). Belum diuji jalan di Windows asli dari sandbox ini
  (sandbox-nya Linux) — kalau pas dicoba ada error, kabari pesan errornya.
