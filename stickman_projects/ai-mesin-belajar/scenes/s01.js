// ADEGAN 1 — NGOBROL SAMA LAYAR (kamar Leo, malam)
// Sync lokal: "layar"@2.8 HP menyala · "NEX"@7.1 NEX keluar dari layar (mata redup, era 1) ·
// "nulis/gambar/video"@9-10.5 tiga kartu melompat · "tujuh"@18.5 angka 70 di dinding · "Buku"@22.3 Buku Waktu bersinar.
// Aturan frame vertikal: semua pemain di x -1.2..+1.2, kamera dist 4-6, target y 1.2-1.5.
import { makeLeo } from './lib/leo.js';
import { makeNEX } from './lib/nex.js';
import { label, shots, timeBook } from './lib/set.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#141b32', bottom: '#2b3552' }, ambient: 0.46, sunDir: [0.4, 0.75, 0.5], shadow: 0.34, outline: '#101018' },
  camera: { handheld: { amp: 0.02, rot: 0.3, freq: 0.3 }, defaults: { fov: 44 } },
  grade: { vignette: 0.28 },
};

const CHATS = ['bantu nulis, dong', 'bikinin gambar', 'video pendek boleh?'];

export default function (S) {
  const { W, cam, props, at, duration, M } = S;

  // ---------- kamar ----------
  props.ground(W, { color: '#2a2f42', hills: false });
  const r = props.room(W, { w: 7.2, d: 6.2, h: 2.9, wall: '#39415c', floor: '#2c2438', floorStyle: 'wood' });
  props.windowOn(W, r.back, { x: -1.6, y: 1.4, size: [1.2, 1.15], sky: ['#101a33', '#26365c'], moon: true, frame: '#cfd6e6' });
  props.bed(W, { pos: [2.1, 0, -1.7], w: 1.15, l: 2.0, color: '#4f6fa8' });
  props.lamp(W, { pos: [-2.7, 0, -1.9], h: 1.5, on: true, color: '#e8c07a', lightColor: '#ffcf8a' });
  // rak dinding sederhana
  for (let i = 0; i < 3; i++) {
    W.box({ pos: [2.55, 1.15 + i * 0.5, -2.95], size: [1.35, 0.05, 0.26], color: '#7a5a3c' });
    W.box({ pos: [2.35 + i * 0.16, 1.27 + i * 0.5, -2.95], size: [0.07, 0.2, 0.16], color: ['#b6543f', '#3f7bb6', '#57a05d'][i] });
  }
  props.table(W, { pos: [0, 0, -1.9], size: [1.7, 0.74, 0.8] });
  props.chair(W, { pos: [0, 0, -1.05], yaw: 6 });
  // poster dinding (dekor, bukan teks)
  W.plane({ size: [0.62, 0.86], pos: [-0.95, 1.95, -3.02], color: '#5b6f9a', rot: [0, 0, 3] });
  W.plane({ size: [0.5, 0.66], pos: [0.95, 1.85, -3.02], color: '#7a5f8c', rot: [0, 0, -4] });

  // ---------- Leo duduk di meja, HP di tangan ----------
  const leo = makeLeo(S, { pos: [0, 0, -1.15], yaw: 4, height: 1.66, cheeks: true });
  leo.act([{ t: 0, pose: 'sit' }, { t: at('yuk', 1), pose: 'stand', blend: 0.35 },
           { t: at('buku', 1) - 0.2, pose: 'pointRight', blend: 0.4 }]);
  leo.face([{ t: 0, eyes: 'normal' }, { t: at('bukan', 1), eyes: 'wide' }, { t: at('namanya', 1), eyes: 'happy' },
            { t: at('santai', 1), eyes: 'normal' }, { t: at('kayaknya', 1), eyes: 'happy' },
            { t: at('buku', 1), eyes: 'wide' }]);

  // HP di atas meja + pendar layar
  const phone = W.box({ pos: [0.34, 0.79, -1.72], size: [0.11, 0.02, 0.22], color: '#12151f', anchor: 'bottom', mat: 'metal', rot: [0, -14, 0] });
  const screen = W.sprite({ pos: [0.34, 0.805, -1.72], size: [0.1, 0.2], anchor: 'bottom', rot: [0, -14, 0],
    draw: (ctx) => { ctx.fillStyle = '#cfe9ff'; ctx.fillRect(-0.05, 0, 0.1, 0.2); } });
  const phoneGlow = W.light({ pos: [0.34, 0.95, -1.6], color: '#bfe4ff', radius: 1.5, intensity: 0.2 });

  // gelembung chat (muncul berurutan saat "nulis / gambar / video")
  const bubbles = CHATS.map((txt, i) => label(S, { text: txt, pos: [-1.02 + i * 0.08, 1.12 + i * 0.32, -1.7],
    size: [0.86 + i * 0.04, 0.21], fontSize: 0.105, bg: 'rgba(12,20,34,0.9)', color: '#dff0ff', accent: '#7fd0ff' }));
  bubbles.forEach((b) => { b.opacity = 0; });

  // ---------- NEX: keluar dari layar, era 1 (redup, kedip lamban, tanpa mulut) ----------
  const nex = makeNEX(S, { pos: [0.86, 1.16, -1.55], size: 0.3, bright: [0.16, 0.3], blink: 5.6,
    agility: 0.7, mood: { mouth: 'none' } });
  nex.body.opacity = 0;
  const nexName = label(S, { text: 'NEX', pos: [0.86, 1.5, -1.55], size: [0.46, 0.2], fontSize: 0.13,
    bg: 'rgba(8,14,26,0.88)', color: '#dff6ff', accent: '#39e0ff' });
  nexName.opacity = 0;

  // angka 70 pudar di dinding belakang saat "tujuh puluh tahun lalu"
  const wall70 = W.sprite({ mode: 'fixed', pos: [-0.1, 2.1, -2.98], size: [2.0, 1.1], anchor: 'center',
    draw: (ctx) => { ctx.save(); ctx.scale(0.001, 0.001); ctx.textAlign = 'center'; ctx.textBaseline = 'middle';
      ctx.fillStyle = 'rgba(255,255,255,0.16)'; ctx.font = '800 900px Poppins, Arial';
      ctx.fillText('70 TAHUN', 0, 0); ctx.restore(); } });
  wall70.opacity = 0;

  // Buku Waktu di meja (bersinar di akhir)
  const book = timeBook(S, { pos: [-0.42, 0.82, -1.78], rot: [0, 10, 0], size: 0.3, glow: 0.75, id: 'bk' });
  // garis cahaya biru yang keluar dari buku (transisi ke masa lalu)
  const line = W.sprite({ pos: [-0.42, 1.9, -1.7], size: [0.5, 2.4], anchor: 'bottom',
    draw: (ctx) => { ctx.save(); ctx.scale(0.001, 0.001);
      const g = ctx.createLinearGradient(0, 0, 0, -1200); g.addColorStop(0, 'rgba(111,208,255,0.05)');
      g.addColorStop(0.5, 'rgba(143,227,255,0.75)'); g.addColorStop(1, 'rgba(255,255,255,0.95)');
      ctx.fillStyle = g; ctx.beginPath();
      ctx.moveTo(-190, 0); ctx.quadraticCurveTo(-60, -600, -150, -1200); ctx.lineTo(150, -1200);
      ctx.quadraticCurveTo(60, -600, 190, 0); ctx.closePath(); ctx.fill(); ctx.restore(); } });
  line.opacity = 0;
  book.rays.visible = false;

  // ---------- kamera ----------
  shots(cam, [
    { t: 0, target: [0.05, 1.2, -1.6], yaw: 6, pitch: 9, dist: 4.8, fov: 45 },
    { t: at('yang', 1), target: [0.2, 1.25, -1.6], yaw: -8, pitch: 10, dist: 4.4, fov: 44 },
    { t: at('namanya', 1), target: [0.45, 1.25, -1.6], yaw: 2, pitch: 7, dist: 4.2, fov: 44 },
    { t: at('pertanyaan', 1), target: [0.1, 1.4, -2.0], yaw: -12, pitch: 11, dist: 6.2, fov: 46 },
    { t: at('buku', 1) - 0.4, target: [-0.15, 1.4, -1.8], yaw: 8, pitch: 12, dist: 4.8, fov: 45 },
    { t: duration, target: [0.1, 1.45, -1.9], yaw: 16, pitch: 14, dist: 6.0, fov: 46 },
  ], duration);

  let started = false;
  return {
    update(t) {
      nex.tick(t);
      // layar HP menyala saat "layar"
      const on = M.clamp((t - at('layar', 1)) / 0.5, 0, 1);
      phoneGlow.intensity = 0.15 + on * 0.85 + Math.sin(t * 7) * 0.05 * on;
      // NEX muncul saat "NEX."
      const app = M.clamp((t - at('namanya', 1) - 0.15) / 0.8, 0, 1);
      nex.body.opacity = app;
      nexName.opacity = M.clamp(app - 0.35, 0, 1);
      // kartu chat melompat
      bubbles.forEach((b, i) => {
        const t0b = [at('nulis', 1), at('gambar', 1), at('video', 1)][i];
        const k = M.clamp((t - t0b) / 0.4, 0, 1);
        b.opacity = k * (t > at('santai', 1) ? M.clamp(1 - (t - at('santai', 1)) / 0.5, 0, 1) : 1);
        b.pos = [b.pos[0], 1.16 + i * 0.3 + Math.sin(t * 2 + i) * 0.015, b.pos[2]];
      });
      // "tujuh puluh tahun lalu" → angka 70 di dinding
      wall70.opacity = M.clamp((t - at('tujuh', 1)) / 0.8, 0, 1) * 0.9 * M.clamp((at('yuk', 1) - t) / 0.8, 0, 1);
      // GAG: "dia belum bakal ngambil alih dunia... kayaknya." → NEX sempat membesar lalu mengecil
      const tG = at('ngambil', 1), tK = at('kayaknya', 1) + 1.1;
      let g = 0;
      if (t > tG && t < tK) g = Math.pow(Math.sin(((t - tG) / (tK - tG)) * Math.PI), 0.75);
      const nsz = 0.3 * (1 + 1.25 * g);
      nex.body.size = [nsz, nsz];
      nex.shadow.size = [nsz * 1.15, nsz * 1.15];
      nex.glow.intensity = 0.1 + 0.9 * (nex.body._st ? nex.body._st.bright : 0.2) + 1.5 * g;
      nex.body.pos = [nex.body.pos[0], 1.16 + 0.28 * g + Math.sin(t * 1.3) * 0.02, nex.body.pos[2]];
      // Buku Waktu: bersinar, terbuka, lalu memuntahkan garis cahaya biru
      const bg = M.clamp((t - (at('buku', 1) - 0.7)) / 0.7, 0, 1);
      book.setOpen(M.clamp((t - at('buka', 1) + 0.15) / 0.9, 0, 1) * bg);
      book.rays.visible = bg > 0.15;
      line.opacity = M.clamp((t - at('buka', 1) - 0.15) / 1.1, 0, 1);
      line.size = [0.5 + 0.55 * line.opacity, 2.4 * (0.35 + 0.65 * line.opacity)];
      // NEX ikut terbang ke garis biru di kalimat terakhir
      const fly = M.clamp((t - at('nex', 2)) / 1.2, 0, 1);
      if (fly > 0) { nex.body.pos = [nex.body.pos[0] + (-0.42 - nex.body.pos[0]) * fly,
        1.16 + 0.3 * fly + Math.sin(t * 1.3) * 0.02, nex.body.pos[2] + (-1.72 - nex.body.pos[2]) * fly];
        nex.body.opacity = 1 - 0.85 * fly; nexName.opacity = 1 - fly; }
      if (!started && t > at('buka', 1)) started = true;
    },
  };
}
