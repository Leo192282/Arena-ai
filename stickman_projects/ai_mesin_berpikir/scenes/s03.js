// S03 — ELIZA 1966 dan musim dingin AI pertama: terminal hijau, antrean, lalu membeku.
import { makeNex, crowd, txt, pill, projector, label3d, cuts, textCanvas, blit } from './lib/common.js';
import { drawBattery } from './lib/gags.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#1a2230', bottom: '#2b3a4a' },
    ambient: 0.95, sunDir: [-0.3, 0.85, 0.5], lightColor: '#e8f4ff', shadow: 0.22,
  },
  camera: { handheld: { amp: 0.018, rot: 0.26, freq: 0.3 }, defaults: { fov: 58 } },
  grade: { tint: '#9fc9b0', amount: 0.1, vignette: 0.3 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;

  const r = P.room(W, { w: 5.6, d: 5.2, h: 2.9, wall: '#cfd9c2', floor: '#7d8474', floorStyle: 'plain', ceiling: '#e6ece2' });
  P.chair(W, { pos: [-1.9, 0, -0.6], rotY: 90, color: '#5a6b5a' });
  W.box({ pos: [0.2, 0, -1.6], size: [1.5, 0.78, 0.8], color: '#6b6f63' });
  W.box({ pos: [0.2, 0.78, -1.6], size: [0.9, 0.06, 0.5], color: '#8d9184' });

  // terminal ELIZA: kotak besar + layar hijau
  const term = W.box({ pos: [1.45, 0, -1.9], size: [1.0, 1.5, 0.85], color: '#b6bcaa' });
  const txEL = textCanvas('ELIZA', { ph: 200, color: '#8effb0' });
  const screen = W.sprite({
    id: 'eliza', pos: [1.45, 1.5, -1.9], size: [1.2, 1.0], mode: 'fixed', rot: [0, -22, 0], layer: 1,
    draw: (ctx, t) => {
      const w = 1.2, h = 1.0;
      ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 0.07);
      ctx.fillStyle = '#0b1a12'; ctx.fill(); ctx.lineWidth = 0.03; ctx.strokeStyle = '#2f5a3a'; ctx.stroke();
      const lw = w * 0.62, lh = lw / txEL.aspect;
      blit(ctx, txEL, -lw / 2, -h * 0.86, lw, lh);
      // baris percakapan berkedip
      ctx.strokeStyle = 'rgba(120,255,170,0.75)'; ctx.lineWidth = 0.012;
      for (let i = 0; i < 3; i++) {
        const on = (Math.sin(t * 2 + i * 1.7) > -0.3) ? 1 : 0.25;
        ctx.globalAlpha = on;
        ctx.beginPath(); ctx.moveTo(-w * 0.34, -h * 0.5 + i * h * 0.13); ctx.lineTo(w * (0.34 - 0.12 * i), -h * 0.5 + i * h * 0.13); ctx.stroke();
      }
      ctx.globalAlpha = 1;
    },
  });

  // orang-orang yang ngobrol sama ELIZA
  const people = [];
  const styles = [
    { x: -2.0, shirt: '#7a6a4a', hair: 'short', beard: null },
    { x: -1.15, shirt: '#4a6a8a', hair: 'curly', beard: null },
    { x: -0.35, shirt: '#8a5a6a', hair: 'bob', beard: null },
  ];
  styles.forEach((st, i) => {
    const h = W.character({ id: 'p' + i, pos: [st.x, 0, 0.55], yaw: 30, height: 1.68, style: { shirt: st.shirt, hair: st.hair, skin: '#e8c49a', body: 'shirt' } });
    h.act([{ t: 0, pose: 'stand', blend: 0 }, { t: 5 + i * 0.6, pose: 'point', blend: 0.4 }, { t: 9, pose: 'think', blend: 0.4 }, { t: 17, pose: 'sad', blend: 0.6 }]);
    h.face([{ t: 0, eyes: 'normal', mouth: 'smile' }, { t: 6, eyes: 'happy', mouth: 'grin' }, { t: 17, eyes: 'half', mouth: 'frown', brows: 'sad' }]);
    people.push(h);
  });

  // Weizenbaum
  const weiz = W.character({
    id: 'weiz', pos: [2.35, 0, 0.1], yaw: -26, height: 1.7,
    style: { shirt: '#d8d2c2', hair: 'side', hairColor: '#e8e8e8', skin: '#e8c49a', beard: 'full', beardColor: '#dcdcdc', body: 'shirt', belt: '#4a4a52' },
  });
  weiz.act([{ t: 0, pose: 'stand', blend: 0 }, { t: at('kaget') - 0.4, pose: 'surprised', blend: 0.3 }, { t: at('kaget') + 0.8, pose: 'facepalm', blend: 0.5 }, { t: 15.5, pose: 'sad', blend: 0.6 }]);
  weiz.face([{ t: 0, eyes: 'normal', mouth: 'flat' }, { t: at('kaget'), eyes: 'wide', mouth: 'o', brows: 'raised' }, { t: 15.5, eyes: 'half', mouth: 'frown', brows: 'sad' }]);

  // grafik dana penelitian yang jatuh
  const chart = W.sprite({
    id: 'chart', pos: [-0.5, 1.9, -2.3], size: [1.5, 0.9], mode: 'fixed', rot: [0, 6, 0], layer: 2, opacity: 0,
    draw: (ctx, t) => {
      const w = 1.5, h = 0.9, p = Math.max(0, Math.min(1, (t - at('dana')) / 2.2));
      ctx.fillStyle = 'rgba(240,245,240,0.94)'; ctx.fillRect(-w / 2, -h, w, h);
      ctx.strokeStyle = '#5a6b5a'; ctx.lineWidth = 0.02; ctx.strokeRect(-w / 2, -h, w, h);
      const bars = 6;
      for (let i = 0; i < bars; i++) {
        const base = 0.85 - i * 0.12 * Math.max(0, p * 1.6 - i * 0.08);
        const bh = h * Math.max(0.06, base) * 0.72;
        ctx.fillStyle = i > 2 ? '#c05a4a' : '#4a8a6a';
        ctx.fillRect(-w * 0.4 + i * (w * 0.8 / bars), -bh, (w * 0.8 / bars) * 0.62, bh);
      }
    },
  });

  // NEX redup
  const nex = makeNex(W, { id: 'nex', pos: [-2.1, 1.9, 1.25], size: 0.5, st: { bright: 0.3, mood: 'flat', glow: 0.12, ant: 0.22, blink: 0.5 } });

  /* kamera */
  cuts(cam, [
    { t: 0, target: [0.4, 1.2, -0.9], yaw: 0, pitch: 3, dist: 5.6, fov: 58 },
    { t: at('ELIZA') + 0.2, cut: true, target: [2.3, 1.5, 0.05], yaw: -24, pitch: 3, dist: 3.5, fov: 54 },
    { t: at('ELIZA') + 3.4, cut: true, target: [1.45, 1.35, -1.85], yaw: -12, pitch: 2, dist: 3.2, fov: 54 },
    { t: at('banyak') + 0.2, cut: true, target: [-0.6, 1.2, 0.0], yaw: 8, pitch: 3, dist: 5.0, fov: 58 },
    { t: at('kaget') + 0.3, cut: true, target: [1.7, 1.3, 0.1], yaw: -18, pitch: 3, dist: 4.0, fov: 56 },
    { t: at('dana') + 0.2, cut: true, target: [-0.35, 1.55, -1.9], yaw: 2, pitch: 4, dist: 4.6, fov: 58 },
    { t: at('musim') + 0.4, cut: true, target: [0.1, 1.15, -0.4], yaw: 10, pitch: 4, dist: 5.6, fov: 58 },
    { t: duration + 0.4, target: [0.1, 1.1, -0.4], yaw: 20, pitch: 4, dist: 6.0, fov: 58 },
  ]);


  return {
    update(t) {
      chart.opacity = S.prog(t, at('janji-janji') - 0.3, at('janji-janji') + 0.5, 'outCubic');
      // NEX meredup & turun saat musim dingin
      const cold = S.prog(t, at('musim') - 0.2, at('musim') + 2.6, 'inOutSine');
      nex.st.bright = 0.3 - 0.24 * cold + 0.05 * Math.sin(t * 1.2);
      nex.st.glow = 0.12 - 0.1 * cold;
      nex.st.mood = cold > 0.6 ? 'sad' : 'flat';
      nex.obj.pos = [-2.1, 1.9 - 0.55 * cold + Math.sin(t) * 0.02, 1.25];
      nex.shadow.pos = [-2.1, 0.012, 1.25];
      nex.st.blink = Math.sin(t * 0.5) > 0.9 ? 1 : 0;
      // orang-orang menunduk setelah musim dingin
      people.forEach((h) => { h.face([{ t: 0, eyes: 'normal', mouth: 'smile' }, { t: at('musim'), eyes: 'half', mouth: 'frown', brows: 'sad', look: [0, 0.3] }]); });
    },
    overlay(ctx, t, Wd, Hd) {
      // gag "mode hemat baterai"
      const tHem = at('hemat');
      const gB = S.envelope(t, tHem - 0.2, tHem + 1.9, 0.28, 0.4);
      if (gB > 0.02) drawBattery(ctx, Wd * 0.78, Hd * 0.30, Hd * 0.11, gB);
      const pr = projector(S);
      label3d(ctx, pr(t, [2.35, 1.96, 0.06]), 'WEIZENBAUM', { size: Hd * 0.016, W: Wd, H: Hd, alpha: 1 });
      // tahun + label musim dingin
      const y = Hd * 0.115;
      pill(ctx, Wd * 0.22, y, Wd * 0.26, Hd * 0.058, { fill: 'rgba(16,26,18,0.55)', stroke: 'rgba(180,240,200,0.4)' });
      txt(ctx, '1966', Wd * 0.22, y, Wd * 0.04, { color: '#d8ffe4', tracking: 3 });
      const a = S.envelope(t, at('musim') - 0.3, at('musim') + 0.4, 0.4, 3.6);
      if (a > 0.01) {
        pill(ctx, Wd * 0.5, Hd * 0.175, Wd * 0.56, Hd * 0.062, { fill: 'rgba(20,40,70,0.62)', stroke: 'rgba(150,210,255,0.5)' });
        txt(ctx, 'MUSIM DINGIN AI', Wd * 0.5, Hd * 0.175, Wd * 0.038, { color: '#dceeff', alpha: a });
      }
      // salju + tint dingin
      const cold = S.prog(t, at('musim') - 0.2, at('musim') + 2.2, 'inOutSine');
      if (cold > 0.01) {
        ctx.save();
        ctx.globalAlpha = cold * 0.42;
        ctx.fillStyle = '#5f8fc4'; ctx.fillRect(0, 0, Wd, Hd);
        ctx.globalAlpha = cold;
        for (let i = 0; i < 70; i++) {
          const seed = (i * 9301 + 49297) % 233280 / 233280;
          const x = ((seed * 1.7 + t * (0.04 + seed * 0.06)) % 1) * Wd;
          const y2 = ((seed * 3.1 + t * (0.05 + seed * 0.05)) % 1) * Hd;
          const r2 = 1.5 + seed * 3.2;
          ctx.fillStyle = `rgba(255,255,255,${0.35 + 0.45 * seed})`;
          ctx.beginPath(); ctx.arc(x, y2, r2, 0, 7); ctx.fill();
        }
        ctx.restore();
      }
    },
  };
}
