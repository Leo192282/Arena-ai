# ai-mesin-belajar

## Konsep

## Pembagian adegan

## Riwayat revisi
- v1: dibuat

## 2026-12-23 — koreksi engine/pipeline saat menyusun 9 adegan (PENTING untuk proyek berikutnya)
1. **Lite3D `cam.shot()` selalu interpolasi antar keyframe** → komposisi tidak pernah "ditaruh".
   Solusi: helper `shots(cam, [{t, target, yaw, pitch, dist, fov}], duration)` di `scenes/lib/set.js`
   yang menduplikasi key 0,45 s sebelum shot berikutnya (hold). `cam.hold(t,dur)` juga tersedia.
2. **Ruang gambar `draw()` pada sprite non-fixed = meter dengan ctx.scale(pxPerMeter)**, tetapi
   `ctx.font = "0.12px"` TIDAK digambar Chrome (di-clamp). Pola wajib: `ctx.scale(0.001,0.001)` lalu
   font & koordinat dikali 1000. Diterapkan di `label()`, `panel()`, `dataStream()`.
3. **Teks overflow kotak** → `label()`/`panel()` kini auto-fit (ukur `measureText`, kecilkan font ≤ 86% lebar).
4. **`props.*` API sebenarnya**: `room(W,{w,d,h,floor,wall,floorStyle,rug,checker}) -> {group,floor,back,left,right}`;
   jendela = `windowOn(W, r.back, {x,y,size,sky,moon,frame,curtain})`; `frameOn(W, wall, {x,y,size,bg,art})`;
   `bed(W,{pos,w,l,color})`; `lamp(W,{pos,h,on,color,lightColor})`; TIDAK ada `props.window`/`props.shelf`.
5. **`panel()` mengembalikan sprite langsung** (bukan `{group}`) dan glow bisa dianimasikan lewat `o.__glow`.
6. **Karakter tidak perlu di-tick** — `W.update` sudah memanggil `ch.state(t)`. Hanya NEX (billboard custom)
   yang butuh `nex.tick(t)`; `nex.set()` tidak persisten (ditimpa tick), ubah `body.opacity` untuk meredupkan.
7. **Frame 9:16 ±6 m = lebar tampak ±2,9 m** → subject utama harus berada di x -1,6..+1,6 untuk shot dekat;
   shot papan/tulisan harus menarget posisi papan itu sendiri (kalau tidak, panel terpotong di tepi).
8. **Aset teks on-screen**: hanya tahun, nama tokoh, nama program/mesin, caption, title card (aturan user).
9. `dataStream()` lama salah (menggambar di koordinat dunia di ruang lokal) → kini tiap glyph sprite digambar
   di (0,0) dan `sp.pos` yang dianimasikan lewat `.tick(t)`.
