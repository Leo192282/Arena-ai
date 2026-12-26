/* Database harga bawaan ScanHarga.
   hargaAsli = harga normal/resmi (atau HET bila ada) sebagai referensi awal.
   Harga toko bersifat contoh awal daerah perkotaan dan bisa berubah;
   pengguna dapat menimpanya lewat tab "Koleksi Saya" (data lokal perangkat). */
window.SEED_PRODUCTS = [
  { barcode:"8994963000011", name:"Indomie Goreng", brand:"Indomie", category:"Mie Instan", unit:"85 g", hargaAsli:3500,
    stores:[{name:"Indomaret",price:3300},{name:"Alfamart",price:3400},{name:"Warung",price:3000},{name:"Marketplace",price:2900}] },
  { barcode:"8996001600016", name:"Aqua Air Mineral", brand:"Aqua", category:"Minuman", unit:"600 ml", hargaAsli:4000,
    stores:[{name:"Indomaret",price:3800},{name:"Alfamart",price:3900},{name:"Warung",price:3500},{name:"Marketplace",price:3200}] },
  { barcode:"8991092710170", name:"Le Minerale", brand:"Le Minerale", category:"Minuman", unit:"600 ml", hargaAsli:3500,
    stores:[{name:"Indomaret",price:3300},{name:"Alfamart",price:3400},{name:"Warung",price:3000},{name:"Marketplace",price:2900}] },
  { barcode:"8992753011018", name:"Beras Premium", brand:"Rojolele", category:"Sembako", unit:"5 kg", hargaAsli:68000,
    stores:[{name:"Indomaret",price:69500},{name:"Alfamart",price:69000},{name:"Pasar",price:65000},{name:"Marketplace",price:64000}] },
  { barcode:"8998888001016", name:"Minyak Goreng Kita", brand:"Minyakita", category:"Sembako", unit:"1 L", hargaAsli:14000,
    stores:[{name:"Indomaret",price:15500},{name:"Alfamart",price:15000},{name:"Warung",price:17000},{name:"Marketplace",price:14500}] },
  { barcode:"8993869002013", name:"Gula Pasir", brand:"GMP", category:"Sembako", unit:"1 kg", hargaAsli:17500,
    stores:[{name:"Indomaret",price:17900},{name:"Alfamart",price:17500},{name:"Warung",price:18000},{name:"Marketplace",price:16500}] },
  { barcode:"8996999003011", name:"Telur Ayam Negeri", brand:"-", category:"Sembako", unit:"1 kg", hargaAsli:28000,
    stores:[{name:"Pasar",price:27000},{name:"Warung",price:29000},{name:"Indomaret",price:31500},{name:"Marketplace",price:26500}] },
  { barcode:"8990001104017", name:"Kopi Kapal Api", brand:"Kapal Api", category:"Minuman", unit:"165 g", hargaAsli:19000,
    stores:[{name:"Indomaret",price:18500},{name:"Alfamart",price:18900},{name:"Warung",price:18000},{name:"Marketplace",price:17500}] },
  { barcode:"8991073015010", name:"Susu UHT Ultra Milk", brand:"Ultra Milk", category:"Susu & Olahan", unit:"1 L", hargaAsli:19500,
    stores:[{name:"Indomaret",price:18900},{name:"Alfamart",price:19200},{name:"Warung",price:20000},{name:"Marketplace",price:18000}] },
  { barcode:"8991002116016", name:"Roti Tawar Sari Roti", brand:"Sari Roti", category:"Roti & Kue", unit:"1 pack", hargaAsli:17000,
    stores:[{name:"Indomaret",price:16500},{name:"Alfamart",price:16800},{name:"Warung",price:16000},{name:"Marketplace",price:15500}] },
  { barcode:"8991615017014", name:"Teh Botol Sosro", brand:"Sosro", category:"Minuman", unit:"450 ml", hargaAsli:5000,
    stores:[{name:"Indomaret",price:4700},{name:"Alfamart",price:4800},{name:"Warung",price:4500},{name:"Marketplace",price:4100}] },
  { barcode:"8994903018014", name:"Chitato Sapi Panggang", brand:"Chitato", category:"Snack", unit:"68 g", hargaAsli:11500,
    stores:[{name:"Indomaret",price:10900},{name:"Alfamart",price:11200},{name:"Warung",price:11000},{name:"Marketplace",price:10200}] },
  { barcode:"8998898009019", name:"Biskuit Oreo", brand:"Oreo", category:"Snack", unit:"123 g", hargaAsli:9000,
    stores:[{name:"Indomaret",price:8600},{name:"Alfamart",price:8800},{name:"Warung",price:8500},{name:"Marketplace",price:7900}] },
  { barcode:"8991014110019", name:"Shampoo Clear", brand:"Clear", category:"Perawatan", unit:"170 ml", hargaAsli:34000,
    stores:[{name:"Indomaret",price:32900},{name:"Alfamart",price:33500},{name:"Warung",price:33000},{name:"Marketplace",price:30500}] },
  { barcode:"8992948012011", name:"Sabun Mandi Lifebuoy", brand:"Lifebuoy", category:"Perawatan", unit:"85 g", hargaAsli:5500,
    stores:[{name:"Indomaret",price:5200},{name:"Alfamart",price:5300},{name:"Warung",price:5000},{name:"Marketplace",price:4700}] },
  { barcode:"8999689001014", name:"Pasta Gigi Pepsodent", brand:"Pepsodent", category:"Perawatan", unit:"190 g", hargaAsli:19500,
    stores:[{name:"Indomaret",price:18900},{name:"Alfamart",price:19200},{name:"Warung",price:19000},{name:"Marketplace",price:17800}] },
  { barcode:"8999999004019", name:"Deterjen Rinso Anti Noda", brand:"Rinso", category:"Rumah Tangga", unit:"700 g", hargaAsli:21500,
    stores:[{name:"Indomaret",price:20900},{name:"Alfamart",price:21200},{name:"Warung",price:21000},{name:"Marketplace",price:19600}] },
  { barcode:"8992722013012", name:"Sarden ABC", brand:"ABC", category:"Makanan Kaleng", unit:"155 g", hargaAsli:12500,
    stores:[{name:"Indomaret",price:11900},{name:"Alfamart",price:12200},{name:"Warung",price:12000},{name:"Marketplace",price:11200}] },
  { barcode:"8994906009019", name:"Kecap Manis ABC", brand:"ABC", category:"Bumbu Dapur", unit:"550 ml", hargaAsli:18500,
    stores:[{name:"Indomaret",price:17900},{name:"Alfamart",price:18200},{name:"Warung",price:18000},{name:"Marketplace",price:16900}] },
  { barcode:"8998856001017", name:"Susu Kental Manis Frisian Flag", brand:"Frisian Flag", category:"Susu & Olahan", unit:"370 g", hargaAsli:12000,
    stores:[{name:"Indomaret",price:11500},{name:"Alfamart",price:11700},{name:"Warung",price:11500},{name:"Marketplace",price:10800}] }
];

/* Estimasi harga asli berdasarkan kata kunci kategori/nama (untuk barcode
   yang belum ada di database). Ini sengaja ditandai "Estimasi" di UI. */
window.estimateHargaAsli = function (text) {
  const t = (" " + (text || "") + " ").toLowerCase();
  const rules = [
    [/beras|rice/, 68000], [/minyak goreng|cooking oil|olive oil|minyakita/, 17000],
    [/gula|sugar/, 17500], [/telur|\begg\b/, 28000], [/kopi|coffee/, 18000],
    [/susu|milk|yoghurt|yogurt/, 19000], [/air mineral|mineral water|drinking water|aqua|eau/, 3500],
    [/spaghetti|pasta(?! gigi)/, 12000], [/mie|noodle|ramen|bihun|soun/, 3500],
    [/teh|\btea\b/, 6000], [/snack|chips|keripik|biskuit|biscuit|wafer|oreo/, 10000],
    [/coklat|chocolate/, 15000], [/roti|bread|cake|kue/, 17000],
    [/sarden|sardine|tuna kaleng/, 12500], [/kecap|saus|sauce/, 10000],
    [/shampoo|sampo/, 32000], [/sabun|soap/, 6000],
    [/deterjen|detergent|pewangi/, 21000], [/pasta gigi|toothpaste|sikat gigi/, 19000],
    [/daging|meat|sosis|kornet/, 35000], [/keju|cheese/, 25000],
    [/jus|juice|sirup|syrup|minuman|drink|soda/, 7000], [/sambal|chili/, 12000]
  ];
  for (const [re, price] of rules) if (re.test(t)) return price;
  return 10000;
};
