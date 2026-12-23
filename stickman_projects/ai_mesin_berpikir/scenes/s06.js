// S06 — Transformer 2017 (8 peneliti, Attention Is All You Need) dan ChatGPT 2022 (1 juta → 100 juta).
import {makeNex, textCanvas, blit, crowd, txt, pill, projector, label3d, cuts} from './lib/common.js';
import { drawTruck } from './lib/gags.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#0e1a2c', bottom: '#1e3247' },
    ambient: 1.15, sunDir: [-0.3, 0.85, 0.5], lightColor: '#eaf4ff', shadow: 0.2,
  },
  camera: { handheld: { amp: 0.02, rot: 0.28, freq: 0.3 }, defaults: { fov: 58 } },
  grade: { tint: '#a8c6e8', amount: 0.08, vignette: 0.28 },
};

export default function (S) {
  const { W, cam, at, duration } = S;

  W.plane({ size: [30, 20], color: '#1b2b40', layer: 0 });

  /* ---------- ZONA A: dokumen Transformer 2017 ---------- */
  const A = -4.6;
  W.box({ pos: [A, 0, -4.4], size: [7.0, 3.6, 0.2], color: '#2b4763' });
  W.light({ pos: [A, 3.0, 1.2], color: '#cfe8ff', radius: 7, intensity: 0.85 });
  // dokumen melayang (kotak putih)
  const docG = W.group({ pos: [A, 1.9, -2.4] });
  const doc = W.box({ parent: docG, pos: [0, 0, 0], size: [2.4, 1.5, 0.05], color: '#f7f5ec' });
  W.box({ parent: docG, pos: [0, 0.52, 0.03], size: [1.05, 0.13, 0.01], color: '#243b53' });
  W.box({ parent: docG, pos: [-0.35, 0.34, 0.03], size: [1.0, 0.06, 0.01], color: '#5ad1ff' });
  for (let i = 0; i < 6; i++) {
    const w2 = (i % 3 === 2 ? 0.5 : 0.86) * (i % 2 ? 1 : 1);
    W.box({ parent: docG, pos: [0.0, 0.14 - i * 0.14, 0.03], size: [w2 + (i % 2 ? 0.2 : 0), 0.055, 0.01], color: '#59646f' });
  }
  for (let i = 0; i < 4; i++) W.box({ parent: docG, pos: [-0.78 + i * 0.5, -0.62, 0.03], size: [0.34, 0.06, 0.01], color: '#6b7581' });

  // 4 peneliti (mewakili 8)
  const team = [-0.9, -0.3, 0.3, 0.9].map((dx, i) => {
    const h = W.character({ id: 'r' + i, pos: [A + dx, 0, -1.2], yaw: 4, height: 1.66, style: { shirt: ['#3a6a8a', '#4a7a52', '#8a5a7a', '#8a6a3a'][i], hair: ['side', 'curly', 'short', 'bob'][i], skin: ['#e6bd94', '#d8a87c', '#f0cba8', '#e0b088'][i], body: 'shirt' } });
    h.act([{ t: 0, pose: 'stand', blend: 0 }, { t: at('Transformer') - 0.3 + i * 0.1, pose: 'pointUp', blend: 0.3 }]);
    h.face([{ t: 0, eyes: 'normal', mouth: 'smile' }, { t: at('Transformer'), eyes: 'happy', mouth: 'grin' }]);
    return h;
  });

  /* ---------- ZONA B: jendela chat ChatGPT 2022 ---------- */
  const B = 4.6;
  W.box({ pos: [B, 0, -4.4], size: [7.0, 3.6, 0.2], color: '#33405a' });
  W.light({ pos: [B, 3.0, 1.2], color: '#d8f4ff', radius: 7, intensity: 0.85 });
  // jendela chat raksasa
  W.box({ pos: [B, 0.4, -3.6], size: [3.4, 2.6, 0.14], color: '#e8f6ff' });
  W.box({ pos: [B, 0.4, -3.52], size: [3.1, 2.3, 0.06], color: '#f7fbff' });
  // tim OpenAI (3 orang)
  const teamB = [-0.75, 0, 0.75].map((dx, i) => {
    const h = W.character({ id: 't' + i, pos: [B + dx, 0, -1.5], yaw: 0, height: 1.66, style: { shirt: ['#2f6b8f', '#4a7a52', '#7a5a8a'][i], hair: ['short', 'side', 'curly'][i], skin: ['#e6bd94', '#d8a87c', '#f0cba8'][i], body: 'shirt' } });
    h.act([{ t: 0, pose: 'stand', blend: 0 }, { t: at('ChatGPT') - 0.3, pose: 'cheer', blend: 0.3 }]);
    h.face([{ t: 0, eyes: 'normal', mouth: 'smile' }, { t: at('ChatGPT'), eyes: 'happy', mouth: 'grin' }]);
    return h;
  });
  const cr = crowd(W, { pos: [B, 0, -4.0], size: [6.0, 1.7], n: 9, color: 'rgba(24,36,54,0.4)', seed: 4 });
  cr.opacity = 0;

  // NEX terbang mengitari angka
  const nex = makeNex(W, { id: 'nex', pos: [B, 1.7, -1.2], size: 0.6, st: { bright: 0.9, mood: 'smile', glow: 0.5, ant: 1, blink: 0.4 } });
  nex.obj.visible = false;

  /* kamera */
  cuts(cam, [
    { t: 0, target: [A, 1.45, -2.0], yaw: 0, pitch: 2, dist: 6.6, fov: 58 },
    { t: at('Tahun') + 0.3, target: [A, 1.6, -2.6], yaw: -4, pitch: 2, dist: 6.0, fov: 58 },
    { t: at('Transformer') + 0.3, cut: true, target: [A, 1.95, -2.7], yaw: 3, pitch: 3, dist: 5.6, fov: 56 },
    { t: at('30') - 0.4, cut: true, target: [B, 1.5, -2.3], yaw: 0, pitch: 2, dist: 6.8, fov: 58 },
    { t: at('Satu') + 0.3, cut: true, target: [B, 1.6, -2.6], yaw: -6, pitch: 2, dist: 5.8, fov: 58 },
    { t: duration + 0.4, target: [B, 1.7, -2.6], yaw: 6, pitch: 2, dist: 5.4, fov: 56 },
  ]);


  const arrows = [0, 1, 2, 3, 4];
  return {
    update(t) {
      // dokumen sedikit melayang & berputar
      docG.rot = [0, Math.sin(t * 0.5) * 6, 0];
      docG.pos = [A, 1.9 + Math.sin(t * 1.1) * 0.05, -2.4];
      docG.visible = t < at('30') - 0.3;
      team.forEach((h) => { h.visible = t < at('30') - 0.3; });
      cr.opacity = S.prog(t, at('paling') - 0.4, at('paling') + 1.0, 'outCubic') * 0.85;
      // NEX muncul saat angka pengguna
      const q = S.prog(t, at('Satu') - 0.4, at('Satu') + 0.6, 'outCubic');
      nex.obj.visible = q > 0.02;
      nex.shadow.visible = q > 0.02;
      nex.st.bright = 0.75 + 0.25 * q;
      nex.st.glow = 0.4 + 0.4 * q;
      nex.st.ant = 0.9 + 0.1 * Math.sin(t * 3);
      nex.st.mood = 'smile';
      nex.st.blink = Math.sin(t * 1.1) > 0.95 ? 1 : 0;
      const ang = t * 0.9;
      nex.obj.pos = [B + Math.cos(ang) * 1.5, 1.85 + Math.sin(t * 2) * 0.08, -2.0 + Math.sin(ang) * 0.4];
      nex.shadow.pos = [nex.obj.pos[0], 0.012, nex.obj.pos[2]];
    },
    overlay(ctx, t, Wd, Hd) {
      // gag "bukan robot Transformer yang bisa jadi truk"
      const tTruk = at('truk');
      const gT = S.envelope(t, tTruk - 0.5, tTruk + 1.7, 0.3, 0.4);
      if (gT > 0.02) drawTruck(ctx, Wd * 0.5, Hd * 0.335, Hd * 0.20, gT);
      const pr = projector(S);
      const y = Hd * 0.115;
      const b2022 = t >= at('30') - 0.2;
      pill(ctx, Wd * 0.26, y, Wd * 0.36, Hd * 0.058, { fill: 'rgba(8,16,28,0.6)', stroke: 'rgba(180,220,255,0.4)' });
      txt(ctx, b2022 ? '30 NOVEMBER 2022' : '2017', Wd * 0.26, y, Wd * 0.03, { color: '#dceeff' });
      if (!b2022) {
        // judul paper di atas dokumen
        const p = pr(t, [A, 2.72, -2.4]);
        pill(ctx, p.x * Wd, p.y * Hd, Wd * 0.78, Hd * 0.058, { fill: 'rgba(12,28,44,0.85)', stroke: 'rgba(150,225,255,0.7)' });
        txt(ctx, 'ATTENTION IS ALL YOU NEED', p.x * Wd, p.y * Hd, Wd * 0.028, { color: '#cdf2ff', tracking: 1 });
        // panah perhatian kata→kata
        const tq = S.prog(t, at('Transformer') - 0.3, at('Transformer') + 0.8, 'outCubic');
        if (tq > 0.02) {
          ctx.save(); ctx.globalAlpha = tq * 0.85; ctx.strokeStyle = '#7fe1ff'; ctx.lineWidth = Wd * 0.004;
          const c = pr(t, [A, 1.5, -2.4]);
          arrows.forEach((i) => {
            const ph = (t * 0.6 + i * 0.2) % 1;
            const x1 = c.x * Wd - Wd * 0.22, x2 = c.x * Wd + Wd * 0.22;
            const yy = c.y * Hd + (i - 2) * Hd * 0.022;
            ctx.beginPath(); ctx.moveTo(x1, yy); ctx.lineTo(x1 + (x2 - x1) * ph, yy); ctx.stroke();
          });
          ctx.restore();
        }
        label3d(ctx, pr(t, [team[0].x, 1.98, -1.2]), '8 PENELITI GOOGLE', { size: Hd * 0.014, W: Wd, H: Hd, alpha: 1, bg: '#e8f6ff', border: '#2f6b8f' });
      } else {
        // jendela chat
        const p = pr(t, [B, 1.9, -3.5]);
        pill(ctx, p.x * Wd, p.y * Hd, Wd * 0.5, Hd * 0.06, { fill: 'rgba(10,40,60,0.9)', stroke: 'rgba(120,225,255,0.9)' });
        txt(ctx, 'ChatGPT', p.x * Wd, p.y * Hd, Wd * 0.038, { color: '#d8f6ff' });
        // angka pengguna
        const n1 = S.prog(t, at('Satu') - 0.2, at('Satu') + 0.5, 'outCubic');
        const n2 = S.prog(t, at('Seratus') - 0.2, at('Seratus') + 0.6, 'outCubic');
        if (n1 > 0.02) {
          const val = n2 > 0 ? '100.000.000' : '1.000.000';
          const col = n2 > 0 ? '#ffe57a' : '#9fe6ff';
          pill(ctx, Wd * 0.5, Hd * 0.235, Wd * (n2 > 0 ? 0.72 : 0.56), Hd * 0.075, { fill: 'rgba(8,16,28,0.86)', stroke: n2 > 0 ? 'rgba(255,210,63,0.9)' : 'rgba(140,235,255,0.85)', lw: 3 });
          txt(ctx, val, Wd * 0.5, Hd * 0.235, Hd * (n2 > 0 ? 0.052 : 0.048), { color: col, alpha: Math.min(1, Math.max(n1, n2) * 1.3), tracking: 1 });
        }
        const fq = S.envelope(t, at('lima') - 0.2, at('lima'), 0.4, 2.6);
        if (fq > 0.02) txt(ctx, '5 hari', Wd * 0.5, Hd * 0.315, Wd * 0.042, { color: '#cdf2ff', alpha: fq });
        const nq = S.envelope(t, at('dua') - 0.2, at('dua'), 0.4, 2.4);
        if (nq > 0.02) txt(ctx, '2 bulan', Wd * 0.5, Hd * 0.315, Wd * 0.042, { color: '#ffe57a', alpha: nq });
        label3d(ctx, pr(t, [teamB[1].x, 1.96, -1.5]), 'TIM OPENAI', { size: Hd * 0.014, W: Wd, H: Hd, alpha: 1, bg: '#e8f6ff', border: '#2f6b8f' });
      }
    },
  };
}
