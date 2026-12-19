# APK Game Explorer

Aplikasi desktop untuk mengekstrak APK Android ke folder dan menjalankan JADX serta Apktool yang disediakan pengguna. Python 3.11 dan Tkinter dipakai agar GUI sederhana dan dapat dikemas menjadi EXE Windows.

## Membuat EXE di Windows

1. Pasang Python 3.11 untuk Windows dengan `py` launcher dan Tkinter.
2. Buka Command Prompt di folder proyek, lalu jalankan `build.bat`.
3. Jalankan `dist\APKGameExplorer.exe`.

Alternatif: jalankan workflow **Build Windows EXE** melalui GitHub Actions, lalu unduh artifact `APKGameExplorer-Windows`. Workflow harus tersedia di repositori GitHub dan diaktifkan; artifact baru ada setelah build sukses.

## Penggunaan

1. Pilih file `.apk` dan folder hasil.
2. Opsional: pilih `jadx.exe` dari distribusi resmi JADX untuk mendapatkan Java hasil dekompilasi. Distribusi berbentuk skrip `.bat` saja tidak dapat digunakan langsung oleh GUI ini.
3. Opsional: pilih `apktool.jar` dan masukkan `java` atau path lengkap `java.exe`; Java harus terpasang untuk Apktool. Gunakan versi Java yang sesuai dengan versi Apktool yang Anda pasang.
4. Klik **Mulai analisis**. Tiap proses membuat folder baru yang unik. Lihat `laporan.json` serta `jadx.log` dan `apktool.log` jika alat digunakan; exit code bukan nol menandakan proses alat gagal atau tidak lengkap.

`original/` berisi isi APK apa adanya; `jadx/` berisi hasil JADX jika dijalankan; `apktool/` berisi hasil decoding dan smali jika dijalankan. `AndroidManifest.xml` pada hasil ekstraksi mentah sering berupa binary XML; hasil Apktool lebih mudah dibaca. Cari nama kelas dan string di `jadx/`, lalu ikuti pemanggilan fungsi untuk memahami alurnya. Aset sering berada di `assets/` atau `res/`; pustaka native berada di `lib/`. `laporan.json` hanya memberikan indikasi Unity/Unreal, bukan identifikasi pasti.

Ekstraksi saja **tidak** mengembalikan kode sumber asli. Nama dapat terobfuscation, hasil dekompilasi dapat tidak lengkap, dan kode native `.so` tidak berubah menjadi Java. Unity IL2CPP, pustaka native, data terenkripsi atau kode yang berada di server memerlukan analisis tambahan; kode server tidak tersedia dari APK. APK split/XAPK, decoding format aset khusus, dan penanganan proteksi tidak didukung secara khusus.

Gunakan hanya pada aplikasi yang Anda berhak analisis. Batas ekstraksi: 100.000 entri, 1 GiB per file, dan 4 GiB total. APK yang tidak valid dapat meninggalkan folder hasil parsial; hapus folder tersebut secara manual.

## Pengujian

```text
python -m unittest discover -s tests -v
```
