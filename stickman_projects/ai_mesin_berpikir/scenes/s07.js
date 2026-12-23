// S07 — Zaman sekarang: kamar Leo modern, ikon kemampuan, AI agent, dan "AI bisa salah".
import {makeNex, iconSprite, txt, pill, projector, label3d, cuts} from './lib/common.js';
import { drawVersionStack, drawStubborn } from './lib/gags.js';
import { LEO_STYLE, leoRoom } from './lib/leo.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#1d2b44', bottom: '#33507a' },
    ambient: 1.05, sunDir: [-0.35, 0.8, 0.5], lightColor: '#e8f2ff', shadow: 0.24,
  },
  camera: { handheld: { amp: 0.02, rot: 0.28, freq: 0.3 }, defaults: { fov: 58 } },
  grade: { tint: '#a8c6e8', amount: 0.08, vignette: 0.28 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;

  leoRoom(W, P, { night: true, modern: true, chair: false });
  W.light({ pos: [0.2, 2.4, 1.0], color: '#cfe4ff', radius: 5.0, intensity: 0.6 });

  const leo = W.character({
    id: 'leo', pos: [-0.75, 0, 0.1], yaw: 12, height: 1.72,
    style: LEO_STYLE,
  });
  leo.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: 1.4, pose: 'point', blend: 0.35 },
    { t: 8.0, pose: 'holdUp', blend: 0.35 },
    { t: 13.4, pose: 'point', blend: 0.35 },
    { t: 18.2, pose: 'handsHips', blend: 0.4 },
    { t: at('salah') - 0.4, pose: 'pointUp', blend: 0.4 },
    { t: at('salah') + 2.0, pose: 'handsHips', blend: 0.5 },
  ]);
  leo.face([
    { t: 0, eyes: 'normal', mouth: 'smile' },
    { t: 1.6, eyes: 'happy', mouth: 'grin', look: [0.4, 0] },
    { t: 8.0, eyes: 'wide', mouth: 'o', brows: 'raised', look: [0.5, 0.1] },
    { t: 18.2, eyes: 'normal', mouth: 'flat', look: [0.2, 0] },
    { t: at('salah') - 0.3, eyes: 'wide', mouth: 'flat', brows: 'worried', look: [0.5, 0] },
    { t: at('semua') - 0.2, eyes: 'half', mouth: 'smirk', look: [0.3, 0] },
  ]);

  // laptop di meja
  // monitor di meja (kotak, bukan sprite) — layar menghadap kamera
  W.box({ pos: [0.8, 0.78, -1.42], size: [0.1, 0.12, 0.1], color: '#2b3040' });
  W.box({ pos: [0.8, 0.95, -1.42], size: [0.72, 0.44, 0.05], color: '#0c1420' });
  W.box({ pos: [0.8, 0.95, -1.385], size: [0.64, 0.36, 0.01], color: '#16394f' });
  for (let i = 0; i < 3; i++) W.box({ pos: [0.68 + i * 0.001, 1.04 - i * 0.09, -1.378], size: [0.34 - i * 0.06, 0.035, 0.01], color: i === 0 ? '#7fe1ff' : '#6fb6cc' });
  // speaker pintar
  W.cylinder({ pos: [1.55, 0.75, -1.2], r: 0.14, h: 0.26, color: '#3a4252' });
  W.light({ pos: [1.55, 1.02, -1.2], color: '#7fe1ff', radius: 0.7, intensity: 0.4 });

  const nex = makeNex(W, { id: 'nex', pos: [0.35, 1.35, -0.2], size: 0.62, st: { bright: 0.95, mood: 'smile', glow: 0.55, ant: 1, blink: 0.4 } });

  // ikon kemampuan
  const kinds = ['text', 'image', 'sound', 'code', 'video'];
  const icons = kinds.map((k, i) => iconSprite(W, k, [-1.6 + i * 0.72, 2.05 + (i % 2) * 0.1, -1.0], { size: 0.42, color: ['#ffd23f', '#5ad1ff', '#9ef0a0', '#ff8ac0', '#c8a8ff'][i], id: 'ic' + i }));

  // jendela chat di laptop + jendela kecil "agent"
  const agentWin = W.sprite({
    id: 'agentWin', pos: [0.75, 1.4, -1.32], size: [0.6, 0.4], mode: 'fixed', rot: [-6, 0, 0], layer: 3, opacity: 0,
    draw: (ctx) => {
      const w = 0.6, h = 0.4;
      ctx.fillStyle = '#0d1a28'; ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 0.03); ctx.fill();
      ctx.strokeStyle = '#5ad1ff'; ctx.lineWidth = 0.01; ctx.stroke();
      ctx.fillStyle = '#9fe6ff'; ctx.fillRect(-w * 0.4, -h * 0.86, w * 0.3, h * 0.08);
      ctx.fillStyle = 'rgba(90,209,255,0.5)'; ctx.fillRect(-w * 0.4, -h * 0.66, w * 0.7, h * 0.06);
      ctx.fillStyle = 'rgba(160,240,255,0.7)'; ctx.fillRect(-w * 0.4, -h * 0.52, w * 0.5, h * 0.06);
    },
  });

  /* kamera */
  cuts(cam, [
    { t: 0, target: [-0.35, 1.2, -0.4], yaw: 0, pitch: 3, dist: 5.2, fov: 58 },
    { t: at('mana-mana') + 0.3, cut: true, target: [-0.3, 1.25, -0.5], yaw: -4, pitch: 3, dist: 4.8, fov: 58 },
    { t: at('gambar') + 0.2, cut: true, target: [-0.1, 1.45, -0.8], yaw: 4, pitch: 4, dist: 4.6, fov: 56 },
    { t: at('agent') + 0.2, cut: true, target: [0.05, 1.3, -1.0], yaw: -8, pitch: 3, dist: 4.4, fov: 54 },
    { t: at('bulan') + 0.3, cut: true, target: [-0.2, 1.3, -0.6], yaw: 6, pitch: 3, dist: 4.8, fov: 56 },
    { t: at('salah') + 0.2, cut: true, target: [-0.1, 1.35, -0.4], yaw: -6, pitch: 2, dist: 4.2, fov: 54 },
    { t: duration + 0.4, target: [-0.1, 1.32, -0.4], yaw: 4, pitch: 3, dist: 4.6, fov: 54 },
  ]);


  return {
    update(t) {
      // ikon muncul berurutan mengikuti ucapan
      const seq = [at('baca'), at('dengar'), at('ngomong'), at('nulis', 1), at('video')];
      icons.forEach((ic, i) => {
        const q = S.prog(t, seq[i] - 0.2, seq[i] + 0.5, 'outBack');
        ic.scale = [0.001 + 0.44 * q, 0.001 + 0.44 * q, 1];
        ic.opacity = q;
        ic.pos = [-1.55 + i * 0.74, 2.05 + (i % 2) * 0.1 + Math.sin(t * 1.6 + i) * 0.04, -1.0];
      });
      // jendela agent muncul saat "AI agent"
      agentWin.opacity = S.prog(t, at('agent') - 0.3, at('agent') + 0.5, 'outCubic');
      // NEX: ekspresif, lalu "?" dan X saat bisa salah
      const bad = S.prog(t, at('salah') - 0.3, at('salah') + 0.5, 'outCubic');
      nex.st.mood = bad > 0.5 ? 'think' : (t > at('agent') ? 'smile' : 'flat');
      nex.st.bright = 0.95 - 0.35 * bad;
      nex.st.glow = 0.55 - 0.2 * bad;
      nex.st.blink = Math.sin(t * 1.4) > 0.93 ? 1 : 0;
      nex.obj.pos = [0.35 + Math.sin(t * 0.8) * 0.06, 1.35 + Math.sin(t * 1.6) * 0.04, -0.2];
      nex.shadow.pos = [nex.obj.pos[0], 0.012, nex.obj.pos[2]];
    },
    overlay(ctx, t, Wd, Hd) {
      // gag "versi baru keluar tiap beberapa bulan" + "kayak orang ngeyel"
      const tVer = at('Versi');
      const gV = S.envelope(t, tVer - 0.15, tVer + 3.6, 0.3, 0.5);
      if (gV > 0.02) {
        const grow = S.prog(t, tVer, tVer + 3.2, 'outCubic');
        drawVersionStack(ctx, Wd * 0.795, Hd * 0.50, Hd * 0.13, gV, 2 + Math.floor(grow * 6));
      }
      const tNg = at('ngeyel');
      const gN = S.envelope(t, tNg - 0.25, tNg + 2.3, 0.3, 0.45);
      if (gN > 0.02) drawStubborn(ctx, Wd * 0.245, Hd * 0.405, Hd * 0.125, gN);
      // chip nama model
      const names = ['GPT', 'Gemini', 'Claude'];
      const ts = [at('GPT'), at('Gemini'), at('Claude')];
      names.forEach((n, i) => {
        const q = S.prog(t, ts[i] - 0.2, ts[i] + 0.4, 'outBack');
        if (q <= 0.02) return;
        const bx = Wd * (0.2 + i * 0.3), by = Hd * 0.155;
        pill(ctx, bx, by, Wd * 0.26, Hd * 0.045, { fill: 'rgba(10,24,40,0.82)', stroke: 'rgba(120,225,255,0.8)' });
        txt(ctx, n, bx, by, Wd * 0.026, { color: '#cdf2ff', alpha: q });
      });
      // label kemampuan
      const caps = [
        { t: at('baca'), s: 'BACA GAMBAR' },
        { t: at('dengar'), s: 'DENGAR SUARA' },
        { t: at('nulis', 1), s: 'NULIS KODE' },
      ];
      caps.forEach((c, i) => {
        const q = S.envelope(t, c.t - 0.2, c.t + 0.1, 0.35, 1.4);
        if (q > 0.02) txt(ctx, c.s, Wd * 0.5, Hd * 0.245, Wd * 0.032, { color: '#9fe6ff', alpha: q, tracking: 1 });
      });
      const ag = S.envelope(t, at('agent') - 0.3, at('agent') + 0.1, 0.4, 3.2);
      if (ag > 0.02) {
        pill(ctx, Wd * 0.5, Hd * 0.215, Wd * 0.44, Hd * 0.058, { fill: 'rgba(10,32,52,0.86)', stroke: 'rgba(140,235,255,0.85)' });
        txt(ctx, 'AI AGENT', Wd * 0.5, Hd * 0.215, Wd * 0.036, { color: '#bdf3ff', alpha: ag, tracking: 2 });
      }
      const vr = S.envelope(t, at('bulan') - 0.3, at('bulan'), 0.35, 2.2);
      if (vr > 0.02) txt(ctx, 'VERSI BARU TIAP BULAN', Wd * 0.5, Hd * 0.26, Wd * 0.03, { color: '#dceeff', alpha: vr, tracking: 1 });
      // "BISA SALAH" + tanda silang
      const bad = S.prog(t, at('salah') - 0.2, at('salah') + 0.5, 'outCubic');
      if (bad > 0.02) {
        const p = projector(S)(t, [nex.obj.pos[0], nex.obj.pos[1] + 0.45, nex.obj.pos[2]]);
        txt(ctx, '✕', p.x * Wd, p.y * Hd, Hd * 0.05, { color: '#ff5c62', alpha: bad, glow: 14 });
        pill(ctx, Wd * 0.5, Hd * 0.215, Wd * 0.5, Hd * 0.058, { fill: 'rgba(60,10,16,0.82)', stroke: 'rgba(255,120,120,0.85)' });
        txt(ctx, 'BISA SALAH', Wd * 0.5, Hd * 0.215, Wd * 0.036, { color: '#ffd0d0', alpha: bad, tracking: 2 });
      }
    },
  };
}
