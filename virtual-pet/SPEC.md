# Spesifikasi: game virtual pet 3D orisinal

## Aturan proyek
Bangun game virtual pet dengan karakter/aset orisinal, terinspirasi mekanik permainan hewan virtual. Kerjakan **satu fase per perintah**, tanpa mengklaim fitur masa depan telah ada. Kode modular dan strict TypeScript; data harga, kebutuhan, item, penyakit, dan sebagainya dipisahkan di `src/data/`. Sementara gunakan pet 3D dari primitive yang ekspresif (kepala, telinga, mata berkedip, mulut, badan, tangan, kaki, ekor), dengan loader pengganti `.glb/.gltf`; audio placeholder menggunakan Web Audio API. Aset final harus memiliki lisensi yang tepat. Jangan gunakan karakter, nama, suara, atau aset orisinal pihak lain.

## Stack & struktur
React + TypeScript + Vite, Three.js via React Three Fiber dan Drei, Zustand dengan persist ke localStorage, Tailwind CSS dan Lucide, Web Audio API. Portrait mobile-first, di tengah layar desktop. Struktur target: `src/components/canvas`, `pet`, `rooms`, `minigames`, `ui`; `src/data`, `store`, `systems`, `types`, dan `App.tsx`.

## Data game
`RoomId`: living_room, kitchen, bathroom, bedroom, backyard. Mood: happy, neutral, sad, sleepy, hungry, dirty, sick, excited, dizzy. Penyakit: null, fever, cold, stomachache, bruise, germs, hiccups.

State: nama, level, xp, xpToNextLevel, coins dan travelTokens; lima status 0–100 (fun, hunger, toilet, cleanliness, energy); currentRoom, isSleeping, isLightOn, isOnToilet, illness, dirtSpots, activeToyId; foodInventory; ownedOutfits dan equippedOutfit (fur, eyes, body, hat, glasses); ownedFurniture dan roomDecor per ruangan (wallpaper, floor, mainItem); unlockedMiniPets (maksimum 5), activeMiniPetIndex dan unlockedStickers; settings sfx, bgm, micEnabled; lastSavedTimestamp.

## Sistem kebutuhan, offline, dan progres
- Tick aktif setiap detik; per detik bangun: fun −0,04, hunger −0,03, toilet −0,035, cleanliness −0,025, energy −0,03. Tidur dalam gelap: energy +0,4/detik dan status lain turun setengah. Clamp 0–100.
- Saat kembali, terapkan waktu riil sejak timestamp, maksimal 24 jam. Penyakit acak berpeluang kecil ketika cleanliness <20, hunger <15, atau setelah pukulan/lemparan berulang; tampilkan gejala khas.
- Aksi rawat memberi XP (+5–50, elus +2). Saat XP melewati ambang, naikkan level, kalikan ambang 1,35, hadiah +50 × level coins dan 2 token; tampilkan perayaan konfeti. Buka mini-pet misalnya pada level 2/4/6/8/10.

## Interaksi pet dan suara
Hitbox kepala/telinga: swipe/elus memberi hati, purr, fun +2 dan XP +2; tap kaget, tiga tap pusing dengan bintang. Badan swipe menggelitik/fun +2, tap suara oof; kaki tap melompat satu kaki. Drag angkat/lempar opsional.

Voice repeat hanya di ruang tamu saat bangun dan mic diaktifkan. Dengan izin getUserMedia dan AnalyserNode, deteksi RMS >0,04, rekam hingga hening 1,2 detik atau maksimal 8 detik, lalu putar dengan playbackRate 1,55 dan lip-sync berdasarkan amplitudo. Penolakan izin harus aman. Suara/SFX awal bersifat sintetis, lalu dapat diganti aset berlisensi.

## Ruangan
1. **Living room:** interaksi pet, voice repeat, wardrobe, tiga mainan (trampolin, samsak, basket), hub mini-game, pintu ke halaman, dekorasi wallpaper/lantai/sofa. Satu dari lima mini-pet tampil aktif, bisa ditukar, ditap dan diberi makan.
2. **Kitchen:** pet di meja; tray makanan scroll dan toko dengan coins. Drag makanan ke mulut, stok berkurang, animasi kunyah dan hunger/XP naik. Makanan normal, spicy (api/merah/fun), cold (biru/menggigil), potion_hungry, potion_energy. Blender menerima dua makanan, memproduksi satu smoothie berwarna campuran.
3. **Bathroom:** hygiene = rata-rata toilet dan cleanliness. Toilet berlangsung 3 detik lalu flush, toilet = 100 dan XP +20. Sabun/spons dengan gesture gosok menambahkan busa dan mengurangi kotoran; shower membilas, cleanliness = 100, XP +25. Medicine cabinet menyediakan penanganan untuk fever, cold, stomachache, bruise, germs, hiccups; drag yang cocok menyembuhkan, fun +15, XP +40; salah menggeleng.
4. **Bedroom:** lampu mati menggelapkan kamar, menidurkan pet, menampilkan Zzz dan mengisi energi; lampu hidup membangunkan.
5. **Backyard/travel:** pesawat/balon dan mini-pet. Lima dunia (hutan, pantai, salju, permen, ajaib), biaya satu token; setelah animasi perjalanan pilih tiga koper berhadiah coins/makanan/outfit/furnitur/stiker; duplikat menjadi coins. Album 6 slot stiker per dunia, halaman lengkap bisa diklaim untuk 500 coins dan item.

## Mini-game
Antarmuka standar `MiniGameProps` dengan `onFinish({score,coinsEarned,xpEarned,funEarned})` dan `onExit`. Tampilkan skor/hadiah dan kurangi sedikit energy. Tiga game 2D modular: Balloon Pop (warna target dan hindari bom), Space Dodge (hindari asteroid dan ambil bintang/koin), Memory/Pet Match (4×4 sebelum waktu habis).

## HUD & polish
Atas: profil/nama, level dan progres XP, coins, travel tokens dan pengaturan. Kontrol sesuai ruangan. Empat tombol navigasi dengan kebutuhan: fun, hunger, rata-rata toilet/cleanliness, energy; hijau >50, kuning 20–50, merah berkedip <20. Halaman dapat diakses dari ruang utama. Transisi ruangan sekitar 0,25 detik; napas, ekor dan kedip setiap 3–5 detik; look-at opsional.

## Roadmap wajib
1. **Foundation:** proyek, tipe, store persist dan offline, HUD empat status, lima ruangan, pet 3D placeholder dengan idle dan kedip.
2. **Living Room & Voice:** hitbox, sentuh/elus/poke, animasi/partikel, rekam/pitch/lip-sync, tiga mainan.
3. **Kitchen:** makanan, toko, drag makan dan efek, blender.
4. **Bathroom & Sickness:** toilet, gosok/bilas, penyakit dan enam obat.
5. **Bedroom & Travel:** kasur/lampu, lima mini-pet, halaman/pesawat, hadiah perjalanan dan album.
6. **Customization & Mini-Games:** wardrobe, dekorasi, hub, tiga mini-game, audio dan transisi.

Fase 1 tidak memasukkan tombol permainan palsu untuk sistem fase berikutnya. Fase berikutnya dimulai hanya setelah perintah terpisah dan tidak boleh merusak fitur sebelumnya.
