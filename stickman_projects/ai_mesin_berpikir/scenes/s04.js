// S04 — Deep Blue 1997: panggung catur, Kasparov vs kotak hitam, skor 3,5-2,5, lalu "belum belajar apa-apa".
import { makeNex, txt, pill, projector, label3d, cuts, textCanvas, blit } from './lib/common.js';
import { drawCalculator } from './lib/gags.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#0a1424', bottom: '#16263c' },
    ambient: 0.98, sunDir: [-0.3, 0.85, 0.5], lightColor: '#eaf2ff', shadow: 0.24,
  },
  camera: { handheld: { amp: 0.018, rot: 0.26, freq: 0.3 }, defaults: { fov: 58 } },
  grade: { tint: '#8fb4e0', amount: 0.12, vignette: 0.34 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;

  // panggung + lantai papan catur
  const r = P.room(W, { w: 6.5, d: 6.0, h: 3.6, wall: '#1b2a42', floor: '#243349', ceiling: '#101a28' });
  W.plane({ pos: [0, 0.02, -0.8], size: [4.2, 4.2], checker: ['#d9d2c2', '#2f3f56'], checkerN: 8, layer: 1 });
  W.light({ pos: [0, 2.6, 0.2], color: '#cfe4ff', radius: 6.0, intensity: 0.62 });
  W.light({ pos: [1.15, 2.0, -0.9], color: '#7fe1ff', radius: 2.0, intensity: 0.5 });
  // meja
  P.table(W, { pos: [0, 0, -0.9], size: [1.8, 0.75, 1.0], color: '#3b4b63' });
  // papan catur kecil di atas meja
  W.plane({ pos: [0, 0.78, -0.9], size: [0.78, 0.78], checker: ['#efe7d2', '#2b3446'], checkerN: 8 });
  // buah catur sederhana
  for (const [x, z, c] of [[-0.2, -1.0, '#f2ead6'], [0.2, -0.85, '#20242e'], [-0.1, -0.75, '#f2ead6'], [0.28, -1.05, '#20242e']]) {
    W.cylinder({ pos: [x, 0.78, z], r: 0.045, h: 0.1, color: c, sides: 12 });
    W.sphere({ pos: [x, 0.92, z], r: 0.04, color: c });
  }

  // Kasparov
  const kas = W.character({
    id: 'kas', pos: [-1.15, 0, -0.5], yaw: -78, height: 1.72,
    style: { shirt: '#2c3f5c', hair: 'curly', hairColor: '#241a12', skin: '#d8a882', body: 'shirt', belt: '#171b24' },
  });
  kas.act([{ t: 0, pose: 'think', blend: 0 }, { t: at('Skornya') - 0.4, pose: 'sad', blend: 0.5 }, { t: at('belajar') - 0.3, pose: 'pointUp', blend: 0.4 }, { t: at('posisi') - 0.2, pose: 'think', blend: 0.4 }]);
  kas.face([{ t: 0, eyes: 'normal', mouth: 'flat', look: [0, 0.2] }, { t: at('Skornya'), eyes: 'half', mouth: 'frown', brows: 'sad' }, { t: at('belajar'), eyes: 'wide', mouth: 'open', brows: 'raised', look: [1, 0] }]);

  // Deep Blue: kotak hitam besar dengan lampu
  const db = W.box({ pos: [1.15, 0, -1.55], size: [1.05, 1.75, 0.9], color: '#232c3d' });
  W.box({ pos: [1.15, 1.75, -1.55], size: [1.15, 0.12, 1.0], color: '#0d1119' });
  const lights = [];
  for (let i = 0; i < 8; i++) {
    lights.push(W.sprite({
      pos: [0.75 + (i % 4) * 0.27, 1.25 - Math.floor(i / 4) * 0.3, -1.06], size: [0.1, 0.1], anchor: 'center', layer: 3,
      draw: (ctx, t) => {
        const on = 0.35 + 0.65 * Math.max(0, Math.sin(t * (2.2 + i * 0.4) + i));
        ctx.fillStyle = `rgba(120,235,255,${on})`; ctx.beginPath(); ctx.arc(0, 0, 0.05, 0, 7); ctx.fill();
      },
    }));
  }
  const txDB = textCanvas('DEEP BLUE', { ph: 190, color: '#bdf3ff' });
  const dbTag = W.sprite({
    id: 'dbtag', pos: [1.15, 1.52, -1.05], size: [0.85, 0.16], mode: 'fixed', rot: [0, 0, 0], layer: 2,
    draw: (ctx) => { const w = 0.85, h = 0.16; blit(ctx, txDB, -w / 2, -h, w, h); },
  });

  // NEX menonton, makin terang
  const nex = makeNex(W, { id: 'nex', pos: [-2.55, 1.7, -0.1], size: 0.56, st: { bright: 0.42, mood: 'flat', glow: 0.2, ant: 0.3, blink: 0.5 } });

  /* kamera */
  cuts(cam, [
    { t: 0, target: [0.1, 1.3, -1.1], yaw: -3, pitch: 6, dist: 5.2, fov: 56 },
    { t: at('Komputer') + 0.2, cut: true, target: [0.3, 1.25, -1.0], yaw: -6, pitch: 4, dist: 5.4, fov: 58 },
    { t: at('Skornya') + 0.3, cut: true, target: [0, 1.75, -1.6], yaw: 0, pitch: 4, dist: 5.6, fov: 58 },
    { t: at('pertama') + 0.3, cut: true, target: [-0.9, 1.3, -0.7], yaw: 14, pitch: 4, dist: 4.2, fov: 54 },
    { t: at('belajar') + 0.2, cut: true, target: [1.2, 1.35, -1.4], yaw: -22, pitch: 3, dist: 4.4, fov: 56 },
    { t: at('posisi') + 0.2, cut: true, target: [0.2, 1.2, -0.9], yaw: 4, pitch: 10, dist: 5.6, fov: 58 },
    { t: duration + 0.4, target: [0.2, 1.3, -0.9], yaw: 12, pitch: 9, dist: 5.2, fov: 58 },
  ]);


  const NUM = Array.from({ length: 18 }, (_, i) => ({ a: (i * 137.5) % 360, r: 0.5 + ((i * 37) % 100) / 100 * 0.9, sp: 0.5 + ((i * 53) % 100) / 100 }));

  return {
    update(t) {
      const q = S.prog(t, at('belajar') - 0.2, at('belajar') + 0.8, 'outCubic');
      db.color = q > 0.4 ? '#1b2330' : '#232c3d';
      nex.st.bright = 0.42 + 0.3 * S.prog(t, at('Komputer'), at('Komputer') + 2.5) + 0.04 * Math.sin(t * 2);
      nex.st.glow = 0.2 + 0.2 * S.prog(t, at('Komputer'), at('Komputer') + 2.5);
      nex.st.blink = Math.sin(t * 0.8) > 0.93 ? 1 : 0;
      nex.st.mood = t > at('menang') ? 'smile' : 'flat';
      nex.obj.pos = [-2.55, 1.7 + Math.sin(t * 1.2) * 0.04, -0.1];
      nex.shadow.pos = [-2.55, 0.012, -0.1];
    },
    overlay(ctx, t, Wd, Hd) {
      // gag "kayak kalkulator raksasa yang jago catur"
      const tKal = at('kalkulator');
      const gK = S.envelope(t, tKal - 0.2, tKal + 2.2, 0.3, 0.45);
      if (gK > 0.02) drawCalculator(ctx, Wd * 0.785, Hd * 0.425, Hd * 0.17, gK);
      const pr = projector(S);
      // papan skor besar
      const sq = S.prog(t, at('Skornya') + 0.15, at('Skornya') + 0.7, 'outBack');
      if (sq > 0.02) {
        const bw = Wd * 0.62 * (0.9 + 0.1 * sq), bh = Hd * 0.075;
        pill(ctx, Wd * 0.5, Hd * 0.30, bw, bh, { fill: 'rgba(8,16,28,0.82)', stroke: 'rgba(255,210,63,0.85)', lw: 3 });
        txt(ctx, '3,5  —  2,5', Wd * 0.5, Hd * 0.30, Hd * 0.046, { color: '#ffe57a', alpha: Math.min(1, sq * 1.3), tracking: 2 });
      }
      // tahun
      const y = Hd * 0.115;
      pill(ctx, Wd * 0.22, y, Wd * 0.24, Hd * 0.058, { fill: 'rgba(8,16,28,0.6)', stroke: 'rgba(180,220,255,0.4)' });
      txt(ctx, '1997', Wd * 0.22, y, Wd * 0.04, { color: '#dceeff', tracking: 3 });
      label3d(ctx, pr(t, [-1.15, 1.95, -0.5]), 'KASPAROV', { size: Hd * 0.016, W: Wd, H: Hd });
      // tanda tanya di atas Deep Blue saat "belum belajar apa-apa"
      const q = S.prog(t, at('belajar') - 0.2, at('belajar') + 0.7, 'outCubic');
      if (q > 0.02) {
        const p = pr(t, [1.15, 2.15, -1.55]);
        txt(ctx, '?', p.x * Wd, p.y * Hd, Hd * 0.07, { color: '#ffd23f', alpha: q, glow: 18 });
      }
      // partikel angka saat "ratusan juta posisi"
      const flow = S.prog(t, at('posisi') - 0.2, at('posisi') + 0.5, 'outCubic');
      if (flow > 0.02) {
        const c = pr(t, [1.15, 1.1, -1.55]);
        NUM.forEach((n, i) => {
          const ph = ((t * n.sp * 0.8 + i * 0.1) % 1);
          const ang = (n.a + t * 40) * Math.PI / 180;
          const x = c.x * Wd + Math.cos(ang) * n.r * Wd * 0.42 * ph;
          const yy = c.y * Hd + Math.sin(ang) * n.r * Hd * 0.2 * ph - ph * Hd * 0.1;
          txt(ctx, String((i * 7919) % 999), x, yy, Hd * 0.012 + Hd * 0.006 * n.sp, { color: '#9fe6ff', alpha: flow * (1 - ph) * 0.9 });
        });
      }
    },
  };
}
