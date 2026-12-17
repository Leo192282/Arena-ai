# Lunyx Video

Notebook Colab untuk membuat klip AI pendek dari teks, tanpa API key atau layanan berbayar. Dibuat terpisah dari mod Minecraft.

## Cara pakai

Buka `Lunyx_Video.ipynb` di Google Colab (atau unggah lewat File → Upload notebook), login Google, pilih Runtime → Change runtime type → T4 GPU, lalu jalankan sel berurutan. Tulis prompt bahasa Inggris pada sel 4. Jalankan sel 5 untuk mengunduh MP4. Untuk membuat video berikutnya, ubah prompt dan jalankan kembali sel 4–5.

Klip bawaan 32 frame pada 8 FPS (4 detik), 256×256, tanpa suara. Pengunduhan model memerlukan koneksi internet dan beberapa GB. GPU dan waktu pakai Colab gratis terbatas dan tidak dijamin tersedia. Jika memori habis, restart sesi dan turunkan jumlah frame. Runtime Colab bersifat sementara; unduh video sebelum sesi berakhir.

Model [ModelScope text-to-video-ms-1.7b](https://huggingface.co/ali-vilab/text-to-video-ms-1.7b) mendukung prompt bahasa Inggris, berkualitas terbatas, dan berlisensi CC-BY-NC-ND untuk penggunaan nonkomersial. [Google Colab FAQ](https://research.google.com/colaboratory/faq.html) menjelaskan batas penggunaan gratis.

## Verifikasi

Format notebook divalidasi; sintaks dan alur generasi diuji secara offline dengan objek tiruan (`python3 -m unittest discover -s video-ai/tests`). Generasi video sebenarnya belum diuji: lingkungan pengembangan tidak memiliki GPU CUDA dan tidak memiliki akses ke Hugging Face/Colab.
