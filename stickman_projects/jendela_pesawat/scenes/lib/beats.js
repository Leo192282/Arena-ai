// Waktu absolut (detik) titik penting narasi, hasil penyelarasan jeda napas.
// Dipakai supaya cue animasi/SFX tidak bergeser gara-gara timing kata "estimated".
export const BEATS = {
  panik: 7.90,
  retak: 8.70,
  menunjuk: 15.20,
  tiga: 20.30,
  tengah: 26.60,
  sebelas: 30.30,
  minus: 34.90,
  tekanan: 37.90,
  delapan: 39.30,
  lubang: 42.30,
  panel: 46.10,
  membuang: 54.70,
  berembun: 59.30,
  membeku: 60.70,
  embun: 62.20,
  bleed: 71.70,
  sengaja: 73.20,
  kerusakan: 78.90,
  jernih: 80.40,
};

export const local = (abs, start) => Math.max(0, abs - start);
