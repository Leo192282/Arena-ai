// S02 — Dartmouth 1956: proposal 31 Agustus 1955, empat ilmuwan, AI punya nama, Logic Theorist.
import {makeNex, board, textCanvas, blit, crowd, txt, pill, projector, label3d, cuts} from './lib/common.js';
import { drawRobotMini, drawSparkles } from './lib/gags.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#3f86d6', bottom: '#bfe4ff' },
    ambient: 0.95, sunDir: [-0.35, 0.85, 0.45], lightColor: '#fff6df', shadow: 0.26, fog: { color: '#bfe4ff', near: 14, far: 40, max: 0.5 },
  },
  camera: { handheld: { amp: 0.02, rot: 0.26, freq: 0.28 }, defaults: { fov: 58 } },
  grade: { vignette: 0.24 },
};

const SCI = [
  { id: 'mcc', name: 'JOHN MCCARTHY', short: 'McCARTHY', shirt: '#2f6b8f', hair: 'side', x: -1.35 },
  { id: 'min', name: 'MARVIN MINSKY', short: 'MINSKY', shirt: '#8a4a7a', hair: 'curly', x: -0.45 },
  { id: 'roc', name: 'NATHANIEL ROCHESTER', short: 'ROCHESTER', shirt: '#3b7a55', hair: 'short', x: 0.45 },
  { id: 'sha', name: 'CLAUDE SHANNON', short: 'SHANNON', shirt: '#a8802f', hair: 'pompadour', x: 1.35 },
];

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;

  // halaman kampus
  P.ground(W, { color: '#5aa544', hills: true });
  W.plane({ size: [26, 26], color: '#68b34c', layer: 0 });
  // gedung Dartmouth
  W.box({ pos: [0, 0, -6.2], size: [11, 5.2, 2.2], color: '#c9bfa6' });
  W.box({ pos: [0, 5.2, -6.2], size: [11.4, 0.5, 2.6], color: '#a99d84' });
  for (let i = 0; i < 5; i++) for (const y of [1.4, 3.0]) W.box({ pos: [-4.2 + i * 2.1, y, -5.08], size: [1.0, 1.1, 0.12], color: '#4f6b86' });
  // pohon
  for (const x of [-5.6, 5.7]) { W.cylinder({ pos: [x, 0, -3.2], r: 0.16, h: 1.5, color: '#6b4a2a' }); W.sphere({ pos: [x, 2.0, -3.2], r: 1.1, color: '#2f7d4a' }); }

  // papan besar ARTIFICIAL INTELLIGENCE (dua baris, tajam)
  const txAI1 = textCanvas('ARTIFICIAL', { ph: 230, color: '#eaf9ff' });
  const txAI2 = textCanvas('INTELLIGENCE', { ph: 230, color: '#7fe1ff' });
  const bAI = W.sprite({
    id: 'bdAI', pos: [0, 2.6, -5.02], size: [3.9, 1.9], mode: 'fixed', rot: [0, 0, 0], layer: 1, texRes: 1024,
    draw: (ctx) => {
      const w = 3.9, h = 1.9;
      ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 0.1);
      ctx.fillStyle = '#123447'; ctx.fill();
      ctx.lineWidth = 0.05; ctx.strokeStyle = '#3fb0d6'; ctx.stroke();
      const l1 = w * 0.86, h1 = l1 / txAI1.aspect;
      blit(ctx, txAI1, -l1 / 2, -h * 0.88, l1, h1);
      const l2 = w * 0.9, h2 = l2 / txAI2.aspect;
      blit(ctx, txAI2, -l2 / 2, -h * 0.88 + h1 + 0.06, l2, h2);
    },
  });
  // papan nama acara
  const bEvent = board(W, { pos: [-3.3, 1.15, -4.9], size: [1.8, 0.9], bg: '#f2ead6', line: '#8a6b3f', text: 'DARTMOUTH', sub: 'SUMMER 1956' });

  // empat ilmuwan
  const sci = SCI.map((c) => {
    const h = W.character({
      id: c.id, pos: [c.x, 0, -2.6], yaw: 0, height: 1.7,
      style: { shirt: c.shirt, hair: c.hair, hairColor: ['#2b1f16', '#3b2a1e', '#4a3a28', '#241a12'][SCI.indexOf(c)], skin: ['#e6bd94', '#d8a87c', '#f0cba8', '#e0b088'][SCI.indexOf(c)], body: 'shirt', belt: '#2a2a33' },
    });
    h.act([{ t: 0, pose: 'stand', blend: 0 }, { t: 6, pose: 'holdUp', blend: 0.4 }, { t: 12, pose: 'pointUp', blend: 0.4 }, { t: 20, pose: 'wave', blend: 0.4 }]);
    h.face([{ t: 0, eyes: 'normal', mouth: 'smile' }, { t: 6, eyes: 'happy', mouth: 'grin' }]);
    return { h, c };
  });

  // dokumen proposal dipegang McCarthy
  const docTex = textCanvas('PROPOSAL', { ph: 150, color: '#2a2018' });
  const doc = W.sprite({
    id: 'doc', size: [0.62, 0.44], anchor: 'center', layer: 2,
    draw: (ctx) => {
      ctx.fillStyle = '#f7f0dc'; ctx.fillRect(-0.31, -0.22, 0.62, 0.44);
      ctx.strokeStyle = '#8a6b3f'; ctx.lineWidth = 0.012; ctx.strokeRect(-0.31, -0.22, 0.62, 0.44);
      ctx.strokeStyle = 'rgba(60,50,35,0.6)'; ctx.lineWidth = 0.008;
      for (let i = 0; i < 4; i++) { ctx.beginPath(); ctx.moveTo(-0.24, -0.1 + i * 0.07); ctx.lineTo(0.24, -0.1 + i * 0.07); ctx.stroke(); }
      const t = docTex, w = 0.5, hh = w / t.aspect;
      blit(ctx, t, -w / 2, -0.2, w, hh);
    },
  });
  W.attach(doc, sci[0].h, { hand: 'both', from: 0.2, to: at('artificial') + 0.4 });

  // kerumunan ilmuwan lain
  const cr1 = crowd(W, { pos: [0, 0, -4.3], size: [9.0, 1.5], n: 12, color: 'rgba(30,46,66,0.30)', seed: 2 });
  const cr2 = crowd(W, { pos: [-4.2, 0, -2.2], size: [3.2, 1.6], n: 5, color: 'rgba(36,52,74,0.4)', seed: 5 });
  cr1.opacity = 0; cr2.opacity = 0;

  // Logic Theorist
  const logic = W.sprite({
    id: 'logic', pos: [2.9, 1.6, -3.4], size: [1.6, 1.05], mode: 'fixed', rot: [0, -22, 0], layer: 1, texRes: 768, opacity: 0,
    draw: (ctx, t) => {
      const w = 1.5, h = 1.0;
      const g = ctx.createRadialGradient(0, -h / 2, 0, 0, -h / 2, w * 0.8);
      g.addColorStop(0, 'rgba(120,235,255,0.55)'); g.addColorStop(1, 'rgba(120,235,255,0)');
      ctx.fillStyle = g; ctx.fillRect(-w / 2, -h * 1.5, w, h * 1.5);
      ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 0.08);
      ctx.fillStyle = '#0f2534'; ctx.fill(); ctx.lineWidth = 0.035; ctx.strokeStyle = '#5ad1ff'; ctx.stroke();
      const tt = textCanvas('LOGIC THEORIST', { ph: 120, color: '#bdf3ff' });
      const tw2 = w * 0.82, th2 = tw2 / tt.aspect;
      blit(ctx, tt, -tw2 / 2, -h * 0.86, tw2, th2);
      ctx.strokeStyle = 'rgba(140,235,255,0.85)'; ctx.lineWidth = 0.012;
      for (let i = 0; i < 3; i++) {
        const p = ((t * 0.35 + i * 0.3) % 1);
        ctx.globalAlpha = 0.35 + 0.6 * Math.sin(p * Math.PI);
        ctx.beginPath(); ctx.moveTo(-w * 0.35, -h * 0.5 + i * h * 0.18); ctx.lineTo(w * 0.35, -h * 0.5 + i * h * 0.18); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  });

  // Newell & Simon
  const nw = W.character({ id: 'newell', pos: [2.0, 0, -2.5], yaw: -18, height: 1.66, style: { shirt: '#4a5a8f', hair: 'buzz', skin: '#e0b088', body: 'shirt' } });
  const sm = W.character({ id: 'simon', pos: [3.5, 0, -2.6], yaw: 18, height: 1.64, style: { shirt: '#7a4a2f', hair: 'short', skin: '#f0cba8', body: 'shirt' } });
  nw.show([{ t: 0, v: false }, { t: at('Newell') - 0.2, v: true }]);
  sm.show([{ t: 0, v: false }, { t: at('Simon') - 0.15, v: true }]);
  nw.act([{ t: at('Newell'), pose: 'pointUp', blend: 0.1 }]);
  sm.act([{ t: at('Simon'), pose: 'pointUp', blend: 0.1 }]);
  nw.face([{ t: 0, eyes: 'happy', mouth: 'grin' }]); sm.face([{ t: 0, eyes: 'happy', mouth: 'smile' }]);
  const labNewell = { x: 2.0, z: -2.5 };
  const labSimon = { x: 3.5, z: -2.6 };

  // NEX kecil di pojok, masih redup
  const nex = makeNex(W, { id: 'nex', pos: [-2.5, 1.25, 1.15], size: 0.62, st: { bright: 0.24, mood: 'flat', glow: 0.1, ant: 0.2, blink: 0.5 } });

  /* kamera */
  cuts(cam, [
    { t: 0, target: [0, 1.9, -3.4], yaw: 0, pitch: 6, dist: 8.4, fov: 58 },
    { t: at('John') - 0.6, cut: true, target: [0, 1.35, -2.55], yaw: -4, pitch: 3, dist: 4.8, fov: 56 },
    { t: at('artificial') - 0.4, cut: true, target: [0, 2.05, -4.55], yaw: 0, pitch: 4, dist: 8.7, fov: 60 },
    { t: at('Musim') + 0.4, cut: true, target: [0, 1.72, -3.5], yaw: 3, pitch: 4, dist: 8.8, fov: 60 },
    { t: at('Newell') - 0.2, cut: true, target: [2.5, 1.35, -2.3], yaw: -12, pitch: 4, dist: 5.4, fov: 56 },
    { t: duration + 0.4, target: [2.6, 1.4, -2.4], yaw: -20, pitch: 4, dist: 5.6, fov: 56 },
  ]);


  let tagQ = [0, 0, 0, 0];
  return {
    update(t) {
      // nama muncul satu per satu
      const names = ['John', 'Marvin', 'Nathaniel', 'Claude'];
      // nama dilukis di overlay (lihat overlay) — simpan progresnya
      tagQ = names.map((nm) => S.prog(t, at(nm) - 0.15, at(nm) + 0.5, 'outBack'));
      // papan AI menyala
      const glow = S.prog(t, at('artificial') - 0.2, at('artificial') + 0.8, 'outCubic');
      bAI.scale = [1, 1 + 0.02 * Math.sin(t * 2), 1];
      // kerumunan muncul saat "dua puluh ilmuwan"
      const cq = S.prog(t, at('Musim') + 0.6, at('Musim') + 1.8, 'outCubic');
      cr1.opacity = cq; cr2.opacity = cq * 0.9;
      // logic theorist
      const lq = S.prog(t, at('Newell') - 0.2, at('Newell') + 0.9, 'outCubic');
      logic.opacity = lq;
      nex.st.blink = Math.sin(t * 0.6) > 0.94 ? 1 : 0;
      nex.st.bright = 0.22 + 0.1 * Math.sin(t * 1.1) + 0.22 * S.prog(t, at('Logic') - 0.3, at('Logic') + 2.2);
      nex.st.glow = 0.1 + 0.25 * glow;
      nex.obj.pos = [-2.5, 1.25 + Math.sin(t * 1.2) * 0.035, 1.15];
      nex.shadow.pos = [-2.5, 0.012, 1.15];
      return;
    },
    overlay(ctx, t, Wd, Hd) {
      // gag "bukan nama robot, ya" + "kayak sulap"
      const tRobot = at('robot');
      const gR = S.envelope(t, tRobot - 0.25, tRobot + 2.0, 0.3, 0.45);
      if (gR > 0.02) {
        const shrink = 1 - 0.45 * S.prog(t, tRobot + 0.6, tRobot + 2.0, 'inOutSine');
        drawRobotMini(ctx, Wd * 0.775, Hd * 0.415, Hd * 0.155 * shrink, gR);
      }
      const tSulap = at('sulap');
      const gS = S.envelope(t, tSulap - 0.15, tSulap + 2.2, 0.25, 0.4);
      if (gS > 0.02) drawSparkles(ctx, Wd * 0.70, Hd * 0.40, Hd * 0.095, gS, t);
      const pr = projector(S);
      const sz = Hd * 0.0165;
      sci.forEach((g, i) => {
        const p = pr(t, [g.c.x, 1.94, -2.6]);
        if (p.depth > 0.2 && tagQ[i] > 0.02) label3d(ctx, p, g.c.short, { size: sz, W: Wd, H: Hd, alpha: Math.min(1, tagQ[i] * 1.4) });
      });
      const lq2 = S.prog(t, at('Newell') - 0.2, at('Newell') + 0.9, 'outCubic');
      if (lq2 > 0.02) {
        label3d(ctx, pr(t, [labNewell.x, 1.94, labNewell.z]), 'NEWELL', { size: sz, W: Wd, H: Hd, alpha: lq2, bg: '#d8ffe4', border: '#2f6b45' });
        label3d(ctx, pr(t, [labSimon.x, 1.94, labSimon.z]), 'SIMON', { size: sz, W: Wd, H: Hd, alpha: lq2, bg: '#ffe9c9', border: '#7a4a2f' });
      }
      const y = Hd * 0.115;
      const a1 = t > at('Nama') - 0.3;
      pill(ctx, Wd * 0.28, y, Wd * 0.34, Hd * 0.058, { fill: 'rgba(10,24,36,0.55)', stroke: 'rgba(190,235,255,0.4)' });
      txt(ctx, '31 AGUSTUS 1955', Wd * 0.28, y, Wd * 0.031, { color: '#e8f8ff' });
      const a2 = S.envelope(t, at('Musim') - 0.5, at('Musim') - 0.1, 0.3, 2.0);
      if (a2 > 0.01) {
        pill(ctx, Wd * 0.5, Hd * 0.165, Wd * 0.44, Hd * 0.058, { fill: 'rgba(12,40,26,0.6)', stroke: 'rgba(180,255,200,0.45)' });
        txt(ctx, 'DARTMOUTH 1956', Wd * 0.5, Hd * 0.165, Wd * 0.036, { color: '#d8ffe4', alpha: a2 });
      }
      const a3 = S.envelope(t, at('nama', 2) - 0.4, at('nama', 2) - 0.05, 0.3, 2.4);
      if (a3 > 0.01) {
        pill(ctx, Wd * 0.5, Hd * 0.24, Wd * 0.5, Hd * 0.062, { fill: 'rgba(20,40,60,0.6)', stroke: 'rgba(140,220,255,0.5)' });
        txt(ctx, 'AI RESMI PUNYA NAMA', Wd * 0.5, Hd * 0.24, Wd * 0.036, { color: '#bdf3ff', alpha: a3 });
      }
    },
  };
}
