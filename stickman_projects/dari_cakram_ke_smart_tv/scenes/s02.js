// S02 (Adegan 3) — John Logie Baird, 1926: demonstrasi televisi mekanik.
import { txt, pill, projector, label3d, cutsAt } from './lib/common.js';
import { LEO_STYLE } from './lib/leo.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#2a2f3c', bottom: '#4a4238' },
    ambient: 0.9, sunDir: [0.2, 0.85, 0.4], lightColor: '#ffe0b0', shadow: 0.28,
  },
  camera: { handheld: { amp: 0.014, rot: 0.22, freq: 0.3 }, defaults: { fov: 46 } },
  grade: { tint: '#c9b28c', amount: 0.12, vignette: 0.3 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;
  const r = P.room(W, { w: 4.8, d: 4.4, h: 2.6, wall: '#5c5346', floor: '#3f362c', floorStyle: 'wood', ceiling: '#6b6152' });
  P.windowOn(W, r.back, { x: 1.35, y: 1.45, size: [0.95, 0.85], sky: ['#2c4152', '#7b8fa2'] });

  // meja kerja panjang
  P.table(W, { pos: [0.0, 0, -1.35], size: [1.75, 0.74, 0.8], color: '#6a4a2c' });
  W.light({ pos: [0.1, 1.4, -1.0], color: '#ffd39a', radius: 2.8, intensity: 0.7 });

  // ---- pemindai mekanik Baird: piringan besar berputar + lampu
  const scan = W.group({ pos: [-0.55, 1.12, -1.2], id: 'scan' });
  W.cylinder({ pos: [0, 0, 0], r: 0.5, h: 0.05, sides: 36, color: '#b8c0c8', parent: 'scan', rot: [90, 0, 0], anchor: 'center' });
  for (let i = 0; i < 30; i++) {
    const a = (i / 30) * Math.PI * 2 * 3.1;
    const rr = 0.1 + (i / 30) * 0.34;
    W.cylinder({ pos: [Math.cos(a) * rr, Math.sin(a) * rr, 0.04], r: 0.018, h: 0.02, sides: 8, color: '#141210', parent: 'scan', rot: [90, 0, 0], anchor: 'center' });
  }
  W.box({ pos: [-0.55, 0.55, -1.25], size: [0.12, 0.55, 0.12], color: '#4a3a24' });

  // ---- penerima (receiver) dengan layar kecil + wajah bergerak
  W.box({ pos: [0.62, 0.62, -1.2], size: [0.72, 0.72, 0.5], color: '#4a4034' });
  W.box({ pos: [0.62, 0.18, -1.15], size: [0.8, 0.1, 0.54], color: '#2f2820' });
  const face = W.sprite({
    id: 'faceScreen', pos: [0.62, 0.66, -0.93], size: [0.5, 0.42], mode: 'fixed', layer: 1, texRes: 512,
    draw: (ctx, t) => {
      const w = 0.5, h = 0.42;
      ctx.fillStyle = '#0d1210'; ctx.fillRect(-w / 2, -h, w, h);
      // wajah stickman sederhana, bergerak & berkedip
      const bob = Math.sin(t * 2.2) * 0.012, tilt = Math.sin(t * 1.1) * 0.03;
      ctx.save(); ctx.translate(0, -h * 0.52 + bob); ctx.rotate(tilt);
      ctx.strokeStyle = '#7fe0b0'; ctx.fillStyle = '#7fe0b0'; ctx.lineWidth = 0.014;
      ctx.beginPath(); ctx.arc(0, 0, h * 0.22, 0, 7); ctx.stroke();
      const blink = Math.sin(t * 5.5) > 0.9 ? 0.006 : 0.018;
      ctx.beginPath(); ctx.ellipse(-0.05, -0.01, 0.016, blink, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.ellipse(0.05, -0.01, 0.016, blink, 0, 0, 7); ctx.fill();
      ctx.beginPath(); ctx.arc(0, 0.05, 0.03, 0.15, Math.PI - 0.15); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(0, h * 0.22); ctx.lineTo(0, h * 0.34); ctx.stroke();
      ctx.restore();
      // garis pindai
      ctx.fillStyle = 'rgba(160,255,200,0.10)';
      for (let i = 0; i < 4; i++) ctx.fillRect(-w / 2, -h + ((t * 0.5 + i * 0.25) % 1) * h, w, 0.01);
      ctx.strokeStyle = '#2a231b'; ctx.lineWidth = 0.028;
      ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 0.1); ctx.stroke();
    },
  });

  // BAIRD
  const baird = W.character({
    id: 'baird', pos: [-1.28, 0, -0.55], yaw: 22, height: 1.7,
    style: { shirt: '#3f3a33', hair: 'side', hairColor: '#1e1710', skin: '#ecc9a2', body: 'shirt', belt: '#241c14' },
  });
  baird.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: at('mendemonstrasikan') - 0.3, pose: 'holdUp', blend: 0.35 },
    { t: at('bergerak') - 0.2, pose: 'point', blend: 0.35 },
    { t: at('kertas') - 0.3, pose: 'cheer', blend: 0.4 },
  ]);
  baird.face([
    { t: 0, eyes: 'normal', mouth: 'smile' },
    { t: at('mendemonstrasikan'), eyes: 'happy', mouth: 'grin' },
    { t: at('kasar'), eyes: 'half', mouth: 'flat' },
    { t: at('bergerak'), eyes: 'wide', mouth: 'open', brows: 'raised' },
  ]);

  // LEO di pinggir
  const leo = W.character({ id: 'leo', pos: [1.35, 0, -0.95], yaw: -40, height: 1.72, style: LEO_STYLE });
  leo.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: at('bergerak') - 0.2, pose: 'think', blend: 0.4 },
    { t: at('kertas'), pose: 'shrug', blend: 0.4 },
  ]);
  leo.face([
    { t: 0, eyes: 'normal', mouth: 'smile', look: [-0.3, 0] },
    { t: at('kasar'), eyes: 'half', mouth: 'smirk' },
    { t: at('bergerak'), eyes: 'star', mouth: 'open', look: [-0.4, 0] },
  ]);

  cutsAt(cam, [
    { t: 0, pos: [0.1, 1.78, 7.2], target: [0.05, 1.05, -1.2], fov: 46 },
    { t: 2.4, cut: true, pos: [-0.9, 1.55, 4.0], target: [-1.25, 1.15, -0.55], fov: 40 },
    { t: 5.2, cut: true, pos: [0.2, 1.15, 2.2], target: [0.62, 0.85, -1.2], fov: 44 },
    { t: 8.5, cut: true, pos: [-0.7, 1.2, 2.6], target: [-0.62, 1.02, -1.2], fov: 46 },
    { t: 12.0, cut: true, pos: [0.0, 1.62, 6.4], target: [0.0, 1.1, -0.9], fov: 46 },
    { t: 15.9, cut: true, pos: [1.35, 1.52, 3.3], target: [1.35, 1.12, -0.95], fov: 40 },
    { t: duration + 0.4, pos: [0.3, 1.55, 4.4], target: [0.2, 1.1, -0.9], fov: 46 },
  ]);

  return {
    update(t) { scan.rot = [0, 0, t * 2.4]; },
    overlay(ctx, t, Wd, Hd) {
      const pr = projector(S);
      const y = Hd * 0.115;
      pill(ctx, Wd * 0.24, y, Wd * 0.26, Hd * 0.058, { fill: 'rgba(22,18,12,0.55)', stroke: 'rgba(235,215,180,0.5)' });
      txt(ctx, '1926', Wd * 0.24, y, Wd * 0.042, { color: '#ffe6c4', tracking: 3 });
      const q = pr(t, [-1.28, 1.95, -0.55]);
      if (q.x > 0.18 && q.x < 0.82) label3d(ctx, q, 'JOHN LOGIE BAIRD', { size: Hd * 0.015, W: Wd, H: Hd });
    },
  };
}
