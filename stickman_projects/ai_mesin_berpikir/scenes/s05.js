// S05 — Mesin belajar: AlexNet 2012 (Toronto) lalu AlphaGo 2016 (Seoul). NEX menyala penuh.
import {makeNex, crowd, txt, pill, projector, label3d, cuts} from './lib/common.js';
import { drawEye } from './lib/gags.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#12213a', bottom: '#22364f' },
    ambient: 1.15, sunDir: [-0.3, 0.85, 0.5], lightColor: '#f0f6ff', shadow: 0.2,
  },
  camera: { handheld: { amp: 0.02, rot: 0.28, freq: 0.3 }, defaults: { fov: 58 } },
  grade: { tint: '#9fc0e8', amount: 0.08, vignette: 0.28 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;

  W.plane({ size: [30, 20], color: '#20334c', layer: 0 });
  W.wall({ from: [-16, -4.2], to: [16, -4.2], h: 5, color: '#2a4160', layer: 0 });

  /* ---------- ZONA KIRI: ImageNet 2012 ---------- */
  const L = -5.2;
  W.box({ pos: [L, 0, -4.6], size: [7.5, 3.6, 0.2], color: '#31506f' });
  W.box({ pos: [5.2, 0, -4.6], size: [7.5, 3.6, 0.2], color: '#4a3a52' });
  W.light({ pos: [L, 3.0, 1.4], color: '#a8d8ff', radius: 7, intensity: 0.9 });
  // papan grafik
  W.box({ pos: [L, 0, -4.05], size: [4.0, 2.6, 0.16], color: '#10203a' });
  const bars = [];
  for (let i = 0; i < 6; i++) bars.push(W.box({ pos: [L - 1.5 + i * 0.6, 0.9, -3.95], size: [0.4, 0.3, 0.24], color: i > 2 ? '#5ad1ff' : '#3f7fa8' }));
  const team = [
    { id: 'h1', x: L - 0.8, shirt: '#2f6b8f', hair: 'side', skin: '#e6bd94' },
    { id: 'h2', x: L + 0.1, shirt: '#4a7a4f', hair: 'curly', skin: '#d8a87c' },
    { id: 'h3', x: L + 1.0, shirt: '#8a5a3a', hair: 'messy', skin: '#f0cba8' },
  ];
  team.forEach((m, i) => {
    const h = W.character({ id: m.id, pos: [m.x, 0, -1.4], yaw: 6, height: 1.7, style: { shirt: m.shirt, hair: m.hair, skin: m.skin, body: 'shirt' } });
    h.act([{ t: 0, pose: 'stand', blend: 0 }, { t: at('AlexNet') - 0.2 + i * 0.15, pose: 'cheer', blend: 0.3 }, { t: at('ImageNet') + 1.2, pose: 'holdUp', blend: 0.4 }]);
    h.face([{ t: 0, eyes: 'normal', mouth: 'smile' }, { t: at('AlexNet'), eyes: 'happy', mouth: 'grin' }]);
  });

  /* ---------- ZONA KANAN: papan Go 2016 ---------- */
  const R = 5.2;
  W.light({ pos: [R, 3.0, 1.4], color: '#ffd9a8', radius: 7, intensity: 0.9 });
  // meja go + papan
  W.box({ pos: [R, 0, -2.0], size: [2.5, 0.72, 1.7], color: '#4a3a2a' });
  W.plane({ pos: [R, 0.74, -2.0], size: [1.9, 1.9], color: '#d9b878', texture: (ctx, t, o, Wd, Hd) => {
    ctx.fillStyle = '#d9b878'; ctx.fillRect(0, 0, Wd, Hd);
    ctx.strokeStyle = 'rgba(70,50,26,0.7)'; ctx.lineWidth = 2;
    for (let i = 0; i <= 12; i++) {
      ctx.beginPath(); ctx.moveTo((i / 12) * Wd, 0); ctx.lineTo((i / 12) * Wd, Hd); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, (i / 12) * Hd); ctx.lineTo(Wd, (i / 12) * Hd); ctx.stroke();
    }
    for (const [u, v, c] of [[0.22, 0.28, '#15181f'], [0.45, 0.3, '#f2f2ee'], [0.32, 0.55, '#15181f'], [0.62, 0.58, '#f2f2ee'], [0.7, 0.38, '#15181f'], [0.5, 0.72, '#15181f'], [0.78, 0.24, '#f2f2ee']]) {
      ctx.fillStyle = c; ctx.beginPath(); ctx.arc(u * Wd, v * Hd, Wd * 0.03, 0, 7); ctx.fill();
    }
  }, texRes: 1024 });
  const lee = W.character({ id: 'lee', pos: [R + 1.1, 0, -1.0], yaw: -60, height: 1.7, style: { shirt: '#2b3446', hair: 'buzz', skin: '#e8c49a', body: 'shirt' } });
  lee.act([{ t: 0, pose: 'think', blend: 0 }, { t: at('Lee') - 0.3, pose: 'surprised', blend: 0.3 }, { t: at('empat') + 0.6, pose: 'sad', blend: 0.6 }]);
  lee.face([{ t: 0, eyes: 'half', mouth: 'flat' }, { t: at('Lee'), eyes: 'wide', mouth: 'o', brows: 'raised' }, { t: at('empat'), eyes: 'half', mouth: 'frown', brows: 'sad' }]);
  const cr = crowd(W, { pos: [R, 0, -3.9], size: [8.0, 1.9], n: 12, color: 'rgba(18,28,44,0.55)', seed: 7 });
  cr.opacity = 0;

  // NEX
  const nex = makeNex(W, { id: 'nex', pos: [0.9, 1.55, -0.2], size: 0.72, st: { bright: 0.35, mood: 'flat', glow: 0.15, ant: 0.3, blink: 0.5 } });
  nex.obj.visible = false;

  /* kamera */
  cuts(cam, [
    { t: 0, target: [L, 1.2, -1.5], yaw: 0, pitch: 3, dist: 6.4, fov: 58 },
    { t: at('2012') - 0.2, cut: true, target: [L + 0.35, 1.2, -2.5], yaw: -2, pitch: 3, dist: 6.6, fov: 58 },
    { t: at('Hinton') + 0.3, cut: true, target: [L + 0.1, 1.25, -2.1], yaw: 6, pitch: 3, dist: 4.6, fov: 54 },
    { t: at('2016') - 0.2, cut: true, target: [R, 1.0, -1.8], yaw: 0, pitch: 7, dist: 6.8, fov: 58 },
    { t: at('Lee') + 0.2, cut: true, target: [R + 0.9, 1.15, -1.2], yaw: -14, pitch: 3, dist: 4.8, fov: 54 },
    { t: at('Dua') + 0.2, cut: true, target: [R, 1.05, -1.9], yaw: 6, pitch: 5, dist: 7.2, fov: 58 },
    { t: at('belajar') - 0.8, cut: true, target: [0.4, 1.4, -0.4], yaw: -8, pitch: 2, dist: 3.0, fov: 52 },
    { t: duration + 0.4, target: [0.35, 1.42, -0.4], yaw: 4, pitch: 2, dist: 2.7, fov: 50 },
  ]);


  return {
    update(t) {
      const g = S.prog(t, at('AlexNet') - 0.2, at('ImageNet') + 0.6, 'outCubic');
      bars.forEach((b, i) => {
        const hgt = 0.3 + (i / 5) * 1.9 * g;
        b.size = [0.4, hgt, 0.24];
        b.pos = [L - 1.5 + i * 0.6, 0.9, -3.95];
      });
      cr.opacity = S.prog(t, at('Dua') + 0.2, at('Dua') + 1.4, 'outCubic') * 0.9;
      const near = S.prog(t, at('belajar') - 0.9, at('belajar') - 0.2, 'outCubic');
      nex.obj.visible = near > 0.02;
      const boost = S.prog(t, at('Dua') - 0.3, at('belajar') + 0.6, 'inOutSine');
      nex.st.bright = 0.35 + 0.65 * boost;
      nex.st.glow = 0.14 + 0.45 * boost;
      nex.st.ant = 0.3 + 0.7 * boost;
      nex.st.mood = boost > 0.5 ? 'smile' : 'flat';
      nex.st.blink = Math.sin(t * 0.8) > 0.94 ? 1 : 0;
      nex.obj.pos = [0.5 - 0.2 * near, 1.5 + Math.sin(t * 1.5) * 0.03, -0.3];
      nex.shadow.pos = [nex.obj.pos[0], 0.012, nex.obj.pos[2]];
      nex.shadow.visible = near > 0.02;
    },
    overlay(ctx, t, Wd, Hd) {
      // gag "mesin akhirnya bisa liat"
      const tLiat = at('liat');
      const gE = S.envelope(t, tLiat - 0.1, tLiat + 1.5, 0.25, 0.4);
      if (gE > 0.02) drawEye(ctx, Wd * 0.5, Hd * 0.265, Hd * 0.09, gE);
      const pr = projector(S);
      const y = Hd * 0.115;
      const y2016 = t >= at('2016') - 0.15;
      pill(ctx, Wd * 0.22, y, Wd * 0.24, Hd * 0.058, { fill: 'rgba(8,16,28,0.6)', stroke: 'rgba(180,220,255,0.4)' });
      txt(ctx, y2016 ? '2016' : '2012', Wd * 0.22, y, Wd * 0.04, { color: '#dceeff', tracking: 3 });
      const aq = S.prog(t, at('AlexNet') - 0.2, at('AlexNet') + 0.6, 'outCubic');
      if (aq > 0.02) {
        pill(ctx, Wd * 0.5, Hd * 0.185, Wd * 0.5, Hd * 0.062, { fill: 'rgba(10,30,50,0.86)', stroke: 'rgba(120,225,255,0.85)' });
        txt(ctx, 'ALEXNET', Wd * 0.5, Hd * 0.185, Wd * 0.042, { color: '#bdf3ff', alpha: aq, tracking: 2 });
      }
      const gq = S.prog(t, at('2016') + 0.4, at('2016') + 1.0, 'outCubic');
      if (gq > 0.02) {
        pill(ctx, Wd * 0.5, Hd * 0.185, Wd * 0.52, Hd * 0.062, { fill: 'rgba(40,22,10,0.86)', stroke: 'rgba(255,200,120,0.9)' });
        txt(ctx, 'ALPHAGO', Wd * 0.5, Hd * 0.185, Wd * 0.042, { color: '#ffd9a0', alpha: gq, tracking: 2 });
      }
      label3d(ctx, pr(t, [R + 1.05, 1.94, -1.0]), 'LEE SEDOL', { size: Hd * 0.016, W: Wd, H: Hd, alpha: gq });
      label3d(ctx, pr(t, [team[0].x, 1.94, -1.4]), 'HINTON', { size: Hd * 0.016, W: Wd, H: Hd, alpha: aq });
      const sq = S.envelope(t, at('empat') - 0.2, at('empat') + 0.3, 0.4, 3.0);
      if (sq > 0.02) {
        pill(ctx, Wd * 0.5, Hd * 0.22, Wd * 0.34, Hd * 0.07, { fill: 'rgba(8,16,28,0.85)', stroke: 'rgba(255,210,63,0.9)', lw: 3 });
        txt(ctx, '4 — 1', Wd * 0.5, Hd * 0.22, Hd * 0.048, { color: '#ffe57a', alpha: sq });
      }
      const sq2 = S.envelope(t, at('belajar') - 0.4, at('belajar'), 0.5, 3.4);
      if (sq2 > 0.02) {
        pill(ctx, Wd * 0.5, Hd * 0.2, Wd * 0.66, Hd * 0.06, { fill: 'rgba(10,32,52,0.82)', stroke: 'rgba(140,235,255,0.85)' });
        txt(ctx, 'BELAJAR SENDIRI', Wd * 0.5, Hd * 0.2, Wd * 0.038, { color: '#bdf3ff', alpha: sq2, tracking: 2 });
      }
      const pq = S.prog(t, at('Dua') - 0.2, at('belajar'), 'outCubic');
      if (pq > 0.02 && nex.obj.visible) {
        const c = pr(t, [nex.obj.pos[0], nex.obj.pos[1], nex.obj.pos[2]]);
        for (let i = 0; i < 22; i++) {
          const ph = ((t * 0.55 + i * 0.045) % 1);
          const ang = (i * 47 + t * 26) * Math.PI / 180;
          const rad = (1 - ph) * Wd * 0.36;
          txt(ctx, '1', c.x * Wd + Math.cos(ang) * rad, c.y * Hd + Math.sin(ang) * rad * 0.6, Hd * 0.012, { color: '#9fe6ff', alpha: pq * ph * 0.9 });
        }
      }
    },
  };
}
