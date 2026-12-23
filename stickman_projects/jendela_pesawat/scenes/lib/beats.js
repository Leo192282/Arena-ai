// Waktu absolut (detik) titik penting narasi, hasil penyelarasan jeda napas.
// Dipakai supaya cue animasi/SFX tidak bergeser gara-gara timing kata "estimated".
export const BEATS = {
  panik: 9.63,
  retak: 11.59,
  menunjuk: 18.37,
  tiga: 24.54,
  tengah: 29.89,
  sebelas: 33.65,
  minus: 38.16,
  tekanan: 40.00,
  delapan: 42.20,
  lubang: 44.00,
  panel: 49.40,
  membuang: 58.00,
  berembun: 62.00,
  membeku: 63.20,
  embun: 65.40,
  bleed: 72.60,
  sengaja: 73.90,
  kerusakan: 78.90,
  jernih: 81.20,
};

export const local = (abs, start) => Math.max(0, abs - start);
