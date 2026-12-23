// S04 (Adegan 5) — BBC 1936: studio, kamera elektronik, siaran terjadwal.
// Tim BBC berdiri di depan backdrop, kamera besar di kanan, Leo di kiri depan.
import { txt, pill, projector, label3d, cutsAt } from './lib/common.js';
import { LEO_STYLE } from './lib/leo.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#1e2634', bottom: '#2e3a48' },
    ambient: 0.98, sunDir: [0.1, 0.9, 0.4], lightColor: '#fff0d0', shadow: 0.26,
  },
  camera: { handheld: { amp: 0.012, rot: 0.2, freq: 0.3 }, defaults: { fov: 48 } },
  grade: { tint: '#c9d6e6', amount: 0.06, vignette: 0.28 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;
  P.room(W, { w: 6.0, d: 5.0, h: 3.05, wall: '#3d4855', floor: '#4a4a4e', floorStyle: 'plain', ceiling: '#2b333d' });

  // backdrop studio
  W.box({ pos: [-0.2, 1.35, -2.55], size: [3.2, 2.6, 0.12], color: '#5c6874' });
  W.box({ pos: [-0.2, 0.05, -2.5], size: [3.2, 0.1, 0.5], color: '#2f353c' });

  // lampu studio
  for (const x of [-2.45, 2.35]) {
    W.cylinder({ pos: [x, 0, -2.2], r: 0.05, h: 2.3, color: '#2a2f36' });
    W.cylinder({ pos: [x, 2.3, -2.2], r: 0.22, h: 0.28, sides: 18, color: '#3a4048' });
    W.light({ pos: [x, 2.2, -1.9], color: '#fff2d6', radius: 3.0, intensity: 0.72 });
  }

  // kamera elektronik besar di tripod (kanan)
  W.cylinder({ pos: [1.85, 0, -1.3], r: 0.055, h: 1.05, color: '#22262c' });
  W.cylinder({ pos: [1.85, 0.05, -1.3], r: 0.3, h: 0.06, sides: 3, color: '#2b3037' });
  W.box({ pos: [1.85, 1.3, -1.3], size: [0.5, 0.44, 0.66], color: '#4a5058' });
  W.cylinder({ pos: [1.85, 1.3, -0.94], r: 0.11, h: 0.22, sides: 18, color: '#2c3138', rot: [90, 0, 0], anchor: 'center' });
  W.box({ pos: [1.85, 1.55, -1.3], size: [0.26, 0.12, 0.3], color: '#33393f' });
  W.light({ pos: [1.7, 1.3, -0.5], color: '#cfe4ff', radius: 1.3, intensity: 0.35 });

  // monitor siaran (di meja kecil kiri belakang)
  W.box({ pos: [-2.3, 0.55, -1.45], size: [0.62, 0.5, 0.4], color: '#33383e' });
  W.box({ pos: [-2.3, 0.16, -1.45], size: [0.5, 0.32, 0.34], color: '#252a30' });
  const mon = W.sprite({
    id: 'bbcMon', pos: [-2.3, 0.58, -1.23], size: [0.44, 0.34], mode: 'fixed', layer: 1, texRes: 384,
    draw: (ctx, t) => {
      const w = 0.44, h = 0.34;
      ctx.fillStyle = '#0a0f12'; ctx.fillRect(-w / 2, -h, w, h);
      ctx.strokeStyle = 'rgba(200,235,255,0.85)'; ctx.lineWidth = 0.012;
      ctx.beginPath(); ctx.arc(0, -h * 0.55, h * 0.2, 0, 7); ctx.stroke();
      ctx.beginPath(); ctx.moveTo(-h * 0.2, -h * 0.55); ctx.lineTo(h * 0.2, -h * 0.55); ctx.stroke();
      ctx.fillStyle = 'rgba(200,235,255,0.35)';
      ctx.fillRect(-w * 0.4, -h * 0.22, w * 0.8 * (0.6 + 0.25 * Math.sin(t * 0.9)), h * 0.05);
      ctx.strokeStyle = '#28303a'; ctx.lineWidth = 0.022;
      ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 0.05); ctx.stroke();
    },
  });

  // tim BBC (3 orang, berlapis)
  const team = [
    { id: 'b1', x: -0.95, z: -1.45, shirt: '#3f5872', hair: 'side', yaw: 8 },
    { id: 'b2', x: -0.05, z: -1.6, shirt: '#5b6b4f', hair: 'short', yaw: 2 },
    { id: 'b3', x: 0.85, z: -1.4, shirt: '#6b4a52', hair: 'curly', yaw: -8 },
  ].map((c) => {
    const h = W.character({
      id: c.id, pos: [c.x, 0, c.z], yaw: c.yaw, height: 1.7,
      style: { shirt: c.shirt, hair: c.hair, hairColor: '#241a12', skin: '#e8c49a', body: 'shirt', belt: '#232a32' },
    });
    h.act([{ t: 0, pose: 'stand', blend: 0 }, { t: at('kamera') - 0.2, pose: 'point', blend: 0.35 }, { t: at('terjadwal') - 0.2, pose: 'cheer', blend: 0.4 }]);
    h.face([{ t: 0, eyes: 'normal', mouth: 'smile' }, { t: at('terjadwal'), eyes: 'happy', mouth: 'grin' }]);
    return h;
  });

  // LEO di kiri depan, mengamati studio
  const leo = W.character({ id: 'leo', pos: [-1.95, 0, -0.35], yaw: 34, height: 1.72, style: LEO_STYLE });
  leo.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: at('studio') - 0.3, pose: 'point', blend: 0.4 },
    { t: at('terjadwal'), pose: 'cheer', blend: 0.4 },
  ]);
  leo.face([
    { t: 0, eyes: 'normal', mouth: 'smile', look: [0.3, 0] },
    { t: at('studio'), eyes: 'wide', mouth: 'open', look: [0.4, 0.1] },
    { t: at('terjadwal'), eyes: 'happy', mouth: 'grin' },
  ]);

  cutsAt(cam, [
    { t: 0, pos: [0.0, 1.85, 8.0], target: [0.0, 1.05, -1.6], fov: 58 },
    { t: 3.4, cut: true, pos: [-0.05, 1.68, 4.7], target: [-0.05, 1.2, -1.5], fov: 48 },
    { t: 8.4, cut: true, pos: [-2.3, 1.0, 0.75], target: [-2.3, 0.62, -1.45], fov: 40 },
    { t: 10.8, cut: true, pos: [-0.6, 1.55, 6.2], target: [0.35, 1.15, -1.4], fov: 52 },
    { t: 13.6, cut: true, pos: [-1.2, 1.55, 4.3], target: [-1.3, 1.15, -0.6], fov: 44 },
    { t: 17.2, cut: true, pos: [-1.5, 1.52, 3.95], target: [-1.95, 1.15, -0.35], fov: 40 },
    { t: 19.6, cut: true, pos: [0.2, 1.6, 5.2], target: [0.1, 1.1, -1.3], fov: 50 },
  ]);

  return {
    update(t) { mon.scale = [1, 1, 1]; },
    overlay(ctx, t, Wd, Hd) {
      const pr = projector(S);
      const y = Hd * 0.115;
      pill(ctx, Wd * 0.24, y, Wd * 0.26, Hd * 0.058, { fill: 'rgba(10,18,28,0.6)', stroke: 'rgba(170,215,255,0.5)' });
      txt(ctx, '1936', Wd * 0.24, y, Wd * 0.042, { color: '#dceeff', tracking: 3 });
      const q = pr(t, [-0.05, 1.94, -1.6]);
      if (q.x > 0.14 && q.x < 0.86) label3d(ctx, q, 'TIM BBC', { size: Hd * 0.015, W: Wd, H: Hd, bg: '#e8f6ff', border: '#2f6b8f' });
    },
  };
}
