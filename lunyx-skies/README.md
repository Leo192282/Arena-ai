# Lunyx Skies 0.1 — shader Minecraft Java

Shaderpack orisinal percobaan yang **terinspirasi** nuansa vanilla Complementary Reimagined dan atmosfer lembut Bliss; bukan gabungan file, bukan modifikasi, bukan produk resmi, dan bukan implementasi setara kedua proyek tersebut. Tidak menyertakan kode/aset mereka. Kedua referensi: [Complementary Reimagined](https://modrinth.com/shader/complementary-reimagined) dan [Bliss](https://modrinth.com/shader/bliss-shader).

## Efek yang dibuat

- Bayangan matahari berbasis shadow map, dengan pilihan sampling satu titik atau PCF 3×3, dan pencahayaan lightmap Minecraft.
- Warna hangat ringan menjelang matahari terbit/terbenam, penyesuaian saturasi/kontras, serta bloom layar yang halus.
- Kabut jarak yang menyesuaikan hujan, dan kilau animasi pada blok air. Air menggunakan tekstur game; kilau ini **bukan refleksi layar**.
- Pilihan profil Performa/Seimbang/Sinematik dan kontrol individual di menu shader. Semua profil memakai shadow map 2048, sehingga tetap ada beban GPU bahkan pada profil Performa.

**Belum ada** awan volumetrik, god rays volumetrik, SSR, refleksi akurat, lampu berwarna flood-fill, dukungan Distant Horizons, LabPBR/parallax, dan mayoritas fitur khusus kedua pack. Kualitas dan performa belum bisa disamakan dengan referensi.

## Pemasangan

1. Gunakan **Minecraft Java Edition** dengan Iris Shaders yang sesuai versi Minecraft.
2. Buka Minecraft → Options → Video Settings → Shader Packs → Open Shader Pack Folder.
3. Salin `Lunyx-Skies-0.1.zip` ke folder tersebut **tanpa diekstrak**. Pilih shader di menu; buka Shader Pack Settings untuk mengubah pilihan.
4. Jika shader gagal dimuat, layar bermasalah, atau FPS turun, matikan shader dan kirim versi Minecraft, versi Iris, GPU, dan log `latest.log` untuk diperbaiki. Pengaturan Performa mengurangi sampling bayangan dan bloom, tetapi tidak menonaktifkan shadow map.

Shader ini ditargetkan untuk jalur shaderpack Iris berbasis OpenGL (GLSL 120/compatibility). **Belum diuji di Minecraft, Iris, OptiFine, GPU fisik, ataupun versi 26.4**; belum ada klaim kompatibilitas versi tertentu. Bukan untuk Minecraft Bedrock/PE. GLSL divalidasi secara statis oleh glslangValidator, tetapi itu tidak membuktikan shader dirender benar oleh Iris.

## Build dan validasi

```sh
# memerlukan Python 3 dan glslangValidator
python3 lunyx-skies/tests/validate.py
python3 lunyx-skies/build.py
```

Output: `lunyx-skies/download/Lunyx-Skies-0.1.zip`. Tidak perlu Java/Gradle untuk mengemas. Jika glslangValidator tidak berada pada PATH, set `GLSLANG_VALIDATOR` ke executable-nya. Script mengekspansi include, memeriksa seluruh pasangan vertex/fragment dan mengompilasi serta menautkannya dalam kedua mode bayangan.
