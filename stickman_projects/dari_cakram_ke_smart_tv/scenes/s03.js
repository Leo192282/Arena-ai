// S03 (Adegan 4) — 1927: jalur elektronik, Farnsworth & Zworykin.
// Dua meja alat berhadapan kiri-kanan, Leo di depan-tengah menjelaskan.
import { txt, pill, projector, label3d, cutsAt } from './lib/common.js';
import { LEO_STYLE } from './lib/leo.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#26303e', bottom: '#3d4a58' },
    ambient: 0.92, sunDir: [-0.2, 0.85, 0.5], lightColor: '#dfeaff', shadow: 0.24,
  },
  camera: { handheld: { amp: 0.012, rot: 0.2, freq: 0.28 }, defaults: { fov: 46 } },
  grade: { tint: '#8fa4c0', amount: 0.06, vignette: 0.3 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;
  P.room(W, { w: 5.6, d: 4.8, h: 2.8, wall: '#48566b', floor: '#3a4452', floorStyle: 'plain', ceiling: '#5c6b80' });

  W.light({ pos: [-1.6, 2.0, -0.4], color: '#cfe2ff', radius: 3.2, intensity: 0.6 });
  W.light({ pos: [1.5, 2.0, -0.4], color: '#ffe3b8', radius: 3.2, intensity: 0.58 });

  // ---- meja kiri: image dissector (tabung panjang) + layar garis
  P.table(W, { pos: [-1.15, 0, -2.0], size: [1.3, 0.75, 0.72], color: '#4c5a6b' });
  W.box({ pos: [-1.15, 0.9, -2.0], size: [0.72, 0.3, 0.42], color: '#39424e' });
  W.cylinder({ pos: [-1.15, 1.2, -2.12], r: 0.09, h: 0.8, sides: 18, color: '#8a949e', rot: [0, 0, 90], anchor: 'center' });
  W.cylinder({ pos: [-0.68, 1.2, -2.12], r: 0.13, h: 0.08, sides: 18, color: '#2f3843', rot: [0, 0, 90], anchor: 'center' });
  const line = W.sprite({
    id: 'lineScreen', pos: [-1.15, 0.98, -1.78], size: [0.5, 0.32], mode: 'fixed', layer: 1, texRes: 384,
    draw: (ctx, t) => {
      const w = 0.5, h = 0.32;
      ctx.fillStyle = '#0b1014'; ctx.fillRect(-w / 2, -h, w, h);
      ctx.fillStyle = 'rgba(127,230,255,0.14)'; ctx.fillRect(-w / 2, -h * 0.62, w, h * 0.2);
      ctx.strokeStyle = '#7fe6ff'; ctx.lineWidth = 0.016; ctx.lineCap = 'round';
      ctx.beginPath(); ctx.moveTo(-w * 0.34, -h * 0.52 + Math.sin(t * 2.4) * 0.01);
      ctx.lineTo(w * 0.34, -h * 0.52); ctx.stroke();
      ctx.strokeStyle = '#2b3540'; ctx.lineWidth = 0.022;
      ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 0.05); ctx.stroke();
    },
  });

  // ---- meja kanan: tabung kamera + penerima
  P.table(W, { pos: [1.05, 0, -2.0], size: [1.3, 0.75, 0.72], color: '#5a5046' });
  W.box({ pos: [1.05, 0.92, -2.0], size: [0.74, 0.34, 0.44], color: '#464246' });
  W.cylinder({ pos: [1.05, 1.24, -2.12], r: 0.1, h: 0.7, sides: 18, color: '#8a8f96', rot: [0, 0, 90], anchor: 'center' });
  W.cylinder({ pos: [1.55, 1.24, -2.12], r: 0.13, h: 0.08, sides: 18, color: '#2f2c30', rot: [0, 0, 90], anchor: 'center' });
  const recv = W.sprite({
    id: 'recvScreen', pos: [1.05, 1.0, -1.78], size: [0.5, 0.32], mode: 'fixed', layer: 1, texRes: 384,
    draw: (ctx, t) => {
      const w = 0.5, h = 0.32;
      ctx.fillStyle = '#0b1014'; ctx.fillRect(-w / 2, -h, w, h);
      // kotak-kotak gambar hasil penerima
      for (let i = 0; i < 6; i++) {
        const a = 0.22 + 0.12 * Math.sin(t * 1.6 + i);
        ctx.fillStyle = `rgba(220,240,255,${a})`;
        ctx.fillRect(-w * 0.42 + (i % 3) * (w * 0.29), -h * 0.82 + Math.floor(i / 3) * h * 0.4, w * 0.24, h * 0.3);
      }
      ctx.strokeStyle = '#2b3540'; ctx.lineWidth = 0.022;
      ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 0.05); ctx.stroke();
    },
  });

  // ---- FARNSWORTH (kiri)
  const farn = W.character({
    id: 'farnsworth', pos: [-1.15, 0, -1.15], yaw: 14, height: 1.7,
    style: { shirt: '#3f4f6b', hair: 'short', hairColor: '#2a1f16', skin: '#e8c49a', body: 'shirt', belt: '#26303c' },
  });
  farn.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: at('Farnsworth') - 0.2, pose: 'pointUp', blend: 0.35 },
    { t: at('1927') - 0.2, pose: 'holdUp', blend: 0.35 },
    { t: at('Zworykin') - 0.3, pose: 'stand', blend: 0.4 },
  ]);
  farn.face([
    { t: 0, eyes: 'normal', mouth: 'smile' },
    { t: at('1927'), eyes: 'happy', mouth: 'grin' },
    { t: at('Zworykin'), eyes: 'normal', mouth: 'flat', look: [0.4, 0] },
  ]);

  // ---- ZWORYKIN (kanan)
  const zwor = W.character({
    id: 'zworykin', pos: [1.05, 0, -1.15], yaw: -14, height: 1.7,
    style: { shirt: '#6b5a3f', hair: 'side', hairColor: '#241a12', skin: '#e8c49a', body: 'shirt', belt: '#2a2118', glasses: true },
  });
  zwor.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: at('Zworykin') - 0.2, pose: 'pointUp', blend: 0.35 },
    { t: at('penerima') - 0.2, pose: 'holdUp', blend: 0.35 },
  ]);
  zwor.face([
    { t: 0, eyes: 'normal', mouth: 'smile' },
    { t: at('Zworykin'), eyes: 'happy', mouth: 'open' },
  ]);

  // ---- LEO di depan kiri, menjelaskan dua jalur
  const leo = W.character({ id: 'leo', pos: [-2.15, 0, 0.3], yaw: 32, height: 1.72, style: LEO_STYLE });
  leo.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: at('Farnsworth') + 0.3, pose: 'point', blend: 0.4 },
    { t: at('Zworykin') + 0.3, pose: 'pointUp', blend: 0.4 },
    { t: at('penerima'), pose: 'think', blend: 0.4 },
  ]);
  leo.face([
    { t: 0, eyes: 'normal', mouth: 'smile', look: [0.2, 0] },
    { t: at('Farnsworth'), eyes: 'wide', mouth: 'open', look: [0.25, 0] },
    { t: at('Zworykin'), eyes: 'wide', mouth: 'open', look: [0.3, -0.1] },
    { t: at('penerima'), eyes: 'happy', mouth: 'grin' },
  ]);

  cutsAt(cam, [
    { t: 0, pos: [0.0, 1.78, 6.6], target: [-0.2, 1.05, -1.4], fov: 52 },
    { t: 3.5, cut: true, pos: [-1.0, 1.52, 3.4], target: [-1.15, 1.2, -1.15], fov: 40 },
    { t: 7.3, cut: true, pos: [-1.1, 1.35, 2.3], target: [-1.15, 1.05, -2.0], fov: 40 },
    { t: 11.8, cut: true, pos: [-1.95, 1.5, 3.9], target: [-2.15, 1.15, 0.3], fov: 40 },
    { t: 13.4, cut: true, pos: [-1.1, 1.28, 1.6], target: [-1.15, 1.0, -1.78], fov: 44 },
    { t: 16.0, cut: true, pos: [1.1, 1.52, 3.4], target: [1.05, 1.2, -1.15], fov: 40 },
    { t: 18.8, cut: true, pos: [1.1, 1.35, 2.3], target: [1.05, 1.05, -2.0], fov: 40 },
    { t: 21.0, cut: true, pos: [0.3, 1.62, 5.0], target: [0.0, 1.1, -1.2], fov: 48 },
    { t: duration + 0.4, pos: [0.1, 1.6, 4.6], target: [0.0, 1.08, -1.2], fov: 48 },
  ]);

  return {
    update(t) { line.scale = [1, 1, 1]; recv.scale = [1, 1, 1]; },
    overlay(ctx, t, Wd, Hd) {
      const pr = projector(S);
      const y = Hd * 0.115;
      pill(ctx, Wd * 0.24, y, Wd * 0.26, Hd * 0.058, { fill: 'rgba(12,20,30,0.6)', stroke: 'rgba(170,215,255,0.5)' });
      txt(ctx, '1927', Wd * 0.24, y, Wd * 0.042, { color: '#dceeff', tracking: 3 });
      const qa = pr(t, [-1.15, 1.94, -1.15]);
      if (qa.x > 0.14 && qa.x < 0.86) label3d(ctx, qa, 'FARNSWORTH', { size: Hd * 0.015, W: Wd, H: Hd });
      const qb = pr(t, [1.05, 1.94, -1.15]);
      if (qb.x > 0.14 && qb.x < 0.86) label3d(ctx, qb, 'ZWORYKIN', { size: Hd * 0.015, W: Wd, H: Hd });
    },
  };
}
