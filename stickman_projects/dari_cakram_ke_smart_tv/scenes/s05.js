// S05 (Adegan 6) — 1953: NTSC color, insinyur RCA, TV warna vs TV hitam-putih.
// Dua TV di meja kerja, dua insinyur di kiri, Leo di kanan.
import { txt, pill, projector, label3d, cutsAt } from './lib/common.js';
import { LEO_STYLE } from './lib/leo.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#2a3140', bottom: '#3a4354' },
    ambient: 0.98, sunDir: [0.15, 0.9, 0.5], lightColor: '#fff3e0', shadow: 0.24,
  },
  camera: { handheld: { amp: 0.012, rot: 0.2, freq: 0.28 }, defaults: { fov: 46 } },
  grade: { tint: '#c3d4e6', amount: 0.05, vignette: 0.28 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;
  P.room(W, { w: 5.8, d: 4.8, h: 2.95, wall: '#3a4150', floor: '#4a4640', floorStyle: 'plain', ceiling: '#2a2f38' });
  W.light({ pos: [0.4, 2.2, 0.6], color: '#fff0d8', radius: 4.2, intensity: 0.7 });
  W.light({ pos: [0.3, 1.35, -0.9], color: '#ffffff', radius: 1.6, intensity: 0.22 });

  // meja pengembangan
  P.table(W, { pos: [0.0, 0, -1.6], size: [1.8, 0.75, 0.8], color: '#5b4a3a' });

  // ---- TV WARNA (batang warna)
  W.box({ pos: [0.42, 0.72, -1.6], size: [0.82, 0.72, 0.5], color: '#4a4038' });
  W.box({ pos: [0.42, 0.31, -1.5], size: [0.9, 0.1, 0.56], color: '#2f2820' });
  const colorTV = W.sprite({
    id: 'colorTV', pos: [0.42, 0.78, -1.33], size: [0.58, 0.44], mode: 'fixed', layer: 1, texRes: 512,
    draw: (ctx, t) => {
      const w = 0.58, h = 0.44;
      ctx.fillStyle = '#0b0f12'; ctx.fillRect(-w / 2, -h, w, h);
      const bars = ['#e04a3f', '#e8b23a', '#e8e04a', '#3fbf6a', '#3aa8d8', '#8a5fc0'];
      bars.forEach((c, i) => {
        ctx.fillStyle = c;
        ctx.fillRect(-w * 0.44 + i * (w * 0.88 / 6), -h * 0.84, w * 0.88 / 6 - 0.004, h * 0.56);
      });
      ctx.fillStyle = 'rgba(255,255,255,0.2)';
      ctx.fillRect(-w * 0.44, -h * 0.24, w * 0.88, h * 0.06);
      ctx.fillStyle = 'rgba(0,0,0,0.35)';
      ctx.fillRect(-w * 0.44, -h * 0.16, w * 0.88, h * 0.12);
      const scan = ((t * 0.6) % 1) * h;
      ctx.fillStyle = 'rgba(255,255,255,0.10)'; ctx.fillRect(-w / 2, -h + scan, w, 0.012);
      ctx.strokeStyle = '#2a231b'; ctx.lineWidth = 0.026;
      ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 0.09); ctx.stroke();
    },
  });

  // ---- TV HITAM-PUTIH (lebih kecil, di kiri meja)
  W.box({ pos: [-0.58, 0.68, -1.6], size: [0.62, 0.56, 0.44], color: '#585046' });
  W.box({ pos: [-0.58, 0.34, -1.52], size: [0.68, 0.08, 0.48], color: '#2f2a24' });
  const bwTV = W.sprite({
    id: 'bwTV', pos: [-0.58, 0.72, -1.36], size: [0.42, 0.32], mode: 'fixed', layer: 1, texRes: 384,
    draw: (ctx, t) => {
      const w = 0.42, h = 0.32;
      ctx.fillStyle = '#0b0e10'; ctx.fillRect(-w / 2, -h, w, h);
      const gg = ctx.createLinearGradient(-w / 2, 0, w / 2, 0);
      gg.addColorStop(0, '#ececec'); gg.addColorStop(0.5, '#8f8f8f'); gg.addColorStop(1, '#383838');
      ctx.fillStyle = gg; ctx.fillRect(-w * 0.42, -h * 0.86, w * 0.84, h * 0.54);
      ctx.strokeStyle = 'rgba(255,255,255,0.9)'; ctx.lineWidth = 0.012;
      ctx.beginPath(); ctx.arc(0, -h * 0.59, h * 0.16, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-h * 0.16, -h * 0.59); ctx.lineTo(h * 0.16, -h * 0.59); ctx.stroke();
      ctx.fillStyle = 'rgba(255,255,255,0.2)'; ctx.fillRect(-w * 0.42, -h * 0.26, w * 0.84, h * 0.07);
      ctx.fillStyle = 'rgba(0,0,0,0.35)'; ctx.fillRect(-w * 0.42, -h * 0.17, w * 0.84, h * 0.1);
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(-w / 2, -h + ((t * 0.5) % 1) * h, w, 0.01);
      ctx.strokeStyle = '#2a231b'; ctx.lineWidth = 0.022;
      ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 0.07); ctx.stroke();
    },
  });

  // ---- insinyur RCA (dua orang bekerja di belakang meja)
  const eng = [
    { id: 'e1', x: -1.25, shirt: '#4a5a72', hair: 'side', glasses: true, yaw: 26 },
    { id: 'e2', x: -0.62, shirt: '#5f6b4f', hair: 'curly', glasses: false, yaw: 16 },
  ].map((c) => {
    const h = W.character({
      id: c.id, pos: [c.x, 0, -2.2], yaw: c.yaw, height: 1.7,
      style: { shirt: c.shirt, hair: c.hair, hairColor: '#241a12', skin: '#e8c49a', body: 'shirt', belt: '#22282f', glasses: c.glasses },
    });
    h.act([{ t: 0, pose: 'think', blend: 0 }, { t: at('1953') - 0.2, pose: 'point', blend: 0.35 }, { t: at('kompatibel') - 0.2, pose: 'holdUp', blend: 0.35 }]);
    h.face([{ t: 0, eyes: 'normal', mouth: 'flat' }, { t: at('1953'), eyes: 'happy', mouth: 'smile' }]);
    return h;
  });

  // LEO di kanan, melihat batang warna
  const leo = W.character({ id: 'leo', pos: [1.25, 0, -0.75], yaw: -38, height: 1.72, style: LEO_STYLE });
  leo.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: at('warna') - 0.3, pose: 'point', blend: 0.4 },
    { t: at('kompatibel'), pose: 'holdUp', blend: 0.4 },
  ]);
  leo.face([
    { t: 0, eyes: 'normal', mouth: 'smile' },
    { t: at('warna'), eyes: 'star', mouth: 'open' },
    { t: at('insinyur'), eyes: 'happy', mouth: 'grin' },
  ]);

  cutsAt(cam, [
    { t: 0, pos: [0.0, 1.7, 5.7], target: [0.0, 1.02, -1.45], fov: 50 },
    { t: 3.0, cut: true, pos: [-0.8, 1.5, 2.3], target: [-0.9, 1.15, -2.15], fov: 40 },
    { t: 5.4, cut: true, pos: [0.42, 1.15, 1.65], target: [0.42, 0.92, -1.6], fov: 40 },
    { t: 9.6, cut: true, pos: [-0.05, 1.05, 3.6], target: [-0.08, 0.9, -1.6], fov: 40 },
    { t: 14.4, cut: true, pos: [1.25, 1.52, 3.9], target: [1.25, 1.15, -0.75], fov: 40 },
    { t: 16.8, cut: true, pos: [0.1, 1.58, 4.8], target: [0.0, 1.02, -1.2], fov: 48 },
  ]);

  return {
    update(t) { colorTV.scale = [1, 1, 1]; bwTV.scale = [1, 1, 1]; },
    overlay(ctx, t, Wd, Hd) {
      const pr = projector(S);
      const y = Hd * 0.115;
      pill(ctx, Wd * 0.24, y, Wd * 0.26, Hd * 0.058, { fill: 'rgba(12,20,30,0.6)', stroke: 'rgba(180,220,255,0.5)' });
      txt(ctx, '1953', Wd * 0.24, y, Wd * 0.042, { color: '#e6f2ff', tracking: 3 });
      const q = pr(t, [-0.95, 1.94, -2.2]);
      if (q.x > 0.14 && q.x < 0.86) label3d(ctx, q, 'INSINYUR RCA', { size: Hd * 0.015, W: Wd, H: Hd, bg: '#e8f6ff', border: '#2f6b8f' });
    },
  };
}
