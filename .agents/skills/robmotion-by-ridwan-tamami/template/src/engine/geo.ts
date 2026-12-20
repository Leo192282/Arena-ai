// RobMotion — geometri bersama. Setiap bentuk dibuat sekali per ukuran lalu dipakai ulang,
// jadi ratusan avatar dan bangunan tidak membuat ribuan geometri baru setiap frame.
import { BufferGeometry, CylinderGeometry, SphereGeometry, TorusGeometry } from "three";
import { RoundedBoxGeometry } from "three/examples/jsm/geometries/RoundedBoxGeometry.js";

const store = new Map<string, BufferGeometry>();

/** Ambil geometri dari cache atau buat dengan `make` bila belum ada. */
export const cached = <G extends BufferGeometry>(key: string, make: () => G): G => {
  const hit = store.get(key);
  if (hit) return hit as G;
  const g = make();
  store.set(key, g);
  return g;
};

/** Kotak bersudut bulat (ciri khas balok plastik). `r` = jari-jari sudut. */
export const box = (w: number, h: number, d: number, r = 0.04, seg = 2) => {
  const rr = Math.max(0.0001, Math.min(r, w * 0.49, h * 0.49, d * 0.49));
  return cached(`b|${w}|${h}|${d}|${rr}|${seg}`, () => new RoundedBoxGeometry(w, h, d, seg, rr));
};

/** Silinder / kerucut terpotong. `ts`/`tl` = sudut awal & panjang busur (untuk potongan). */
export const cyl = (rt: number, rb: number, h: number, seg = 32, open = false, ts = 0, tl = Math.PI * 2) =>
  cached(`c|${rt}|${rb}|${h}|${seg}|${open}|${ts}|${tl}`, () => new CylinderGeometry(rt, rb, h, seg, 1, open, ts, tl));

/** Bola (atau sebagian bola: `thetaLen` < π untuk kubah). */
export const sphere = (r: number, ws = 32, hs = 16, phiLen = Math.PI * 2, thetaLen = Math.PI) =>
  cached(`s|${r}|${ws}|${hs}|${phiLen}|${thetaLen}`, () => new SphereGeometry(r, ws, hs, 0, phiLen, 0, thetaLen));

/** Donat (mata rantai, cincin, sorban). */
export const torus = (R: number, r: number, rs = 8, ts = 48, arc = Math.PI * 2) =>
  cached(`t|${R}|${r}|${rs}|${ts}|${arc}`, () => new TorusGeometry(R, r, rs, ts, arc));
