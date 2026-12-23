// S01 (Adegan 2) — Paul Nipkow, 1884: cakram pemindai berlubang.
import { txt, pill, projector, label3d, cutsAt } from './lib/common.js';
import { LEO_STYLE } from './lib/leo.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#c9d8e6', bottom: '#e8dcc6' },
    ambient: 0.98, sunDir: [-0.4, 0.8, 0.45], lightColor: '#ffe9c4', shadow: 0.24,
  },
  camera: { handheld: { amp: 0.014, rot: 0.22, freq: 0.3 }, defaults: { fov: 46 } },
  grade: { tint: '#e6cfa8', amount: 0.05, vignette: 0.3 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;
  const r = P.room(W, { w: 5.0, d: 4.6, h: 2.7, wall: '#7d6a52', floor: '#5d4a38', floorStyle: 'wood', ceiling: '#cbb79a' });
  P.windowOn(W, r.back, { x: -1.15, y: 1.5, size: [1.3, 1.05], sky: ['#9cc4e6', '#e8f2ff'] });

  // meja kerja
  P.table(W, { pos: [0.35, 0, -1.35], size: [1.7, 0.74, 0.85], color: '#7a5a38' });
  // lampu minyak
  W.cylinder({ pos: [-0.55, 0.74, -1.45], r: 0.075, h: 0.22, color: '#e6c98a' });
  W.light({ pos: [0.2, 1.35, -1.1], color: '#ffcf8a', radius: 2.6, intensity: 0.6 });

  // ---- cakram pemindai berlubang (berputar)
  const disc = W.group({ pos: [0.35, 1.08, -1.28], id: 'disc' });
  W.cylinder({ pos: [0, 0, 0], r: 0.56, h: 0.05, sides: 40, color: '#c3ccd4', parent: 'disc', rot: [90, 0, 0], anchor: 'center' });
  W.cylinder({ pos: [0, 0, 0.03], r: 0.075, h: 0.03, sides: 20, color: '#8f9aa4', parent: 'disc', rot: [90, 0, 0], anchor: 'center' });
  for (let i = 0; i < 16; i++) {
    const a = (i / 16) * Math.PI * 2 * 1.9;
    const rr = 0.14 + (i / 16) * 0.36;
    W.cylinder({
      pos: [Math.cos(a) * rr, Math.sin(a) * rr, 0.035], r: 0.028, h: 0.02, sides: 10,
      color: '#1d1a16', parent: 'disc', rot: [90, 0, 0], anchor: 'center',
    });
  }
  // penyangga cakram
  W.box({ pos: [0.35, 0.5, -1.32], size: [0.1, 0.5, 0.1], color: '#5d4526' });

  // NIPKOW
  const nip = W.character({
    id: 'nipkow', pos: [-0.6, 0, -0.78], yaw: 16, height: 1.7,
    style: { shirt: '#5b5346', hair: 'side', hairColor: '#241a10', skin: '#e8c49a', body: 'shirt', belt: '#2a2118', beard: 'mustache', beardColor: '#2b1f14' },
  });
  nip.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: at('cakram') - 0.3, pose: 'pointUp', blend: 0.35 },
    { t: at('baris') - 0.2, pose: 'point', blend: 0.35 },
    { t: at('bekerja') - 0.4, pose: 'shrug', blend: 0.4 },
  ]);
  nip.face([
    { t: 0, eyes: 'normal', mouth: 'smile' },
    { t: at('cakram'), eyes: 'happy', mouth: 'open' },
    { t: at('bekerja'), eyes: 'half', mouth: 'flat', brows: 'sad' },
  ]);

  // LEO mengamati
  const leo = W.character({ id: 'leo', pos: [1.25, 0, -0.7], yaw: -38, height: 1.72, style: LEO_STYLE });
  leo.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: at('cakram') + 0.3, pose: 'think', blend: 0.4 },
    { t: at('bekerja'), pose: 'shrug', blend: 0.4 },
  ]);
  leo.face([
    { t: 0, eyes: 'normal', mouth: 'smile', look: [-0.3, 0] },
    { t: at('baris'), eyes: 'wide', mouth: 'open', look: [-0.4, 0.1] },
    { t: at('bekerja'), eyes: 'half', mouth: 'smirk' },
  ]);

  cutsAt(cam, [
    { t: 0, pos: [0.35, 1.72, 6.1], target: [0.22, 1.05, -1.1], fov: 46 },
    { t: 3.4, cut: true, pos: [0.15, 1.35, 3.15], target: [0.35, 1.05, -1.28], fov: 44 },
    { t: 7.0, cut: true, pos: [-0.6, 1.52, 3.6], target: [-0.6, 1.15, -0.78], fov: 40 },
    { t: 8.6, cut: true, pos: [0.2, 1.68, 5.15], target: [0.2, 1.1, -0.95], fov: 46 },
    { t: 12.6, cut: true, pos: [1.25, 1.52, 3.4], target: [1.25, 1.15, -0.7], fov: 40 },
    { t: 16.7, cut: true, pos: [0.2, 1.68, 6.0], target: [0.25, 1.1, -0.9], fov: 46 },
    { t: duration + 0.4, pos: [0.5, 1.62, 5.4], target: [0.3, 1.1, -0.9], fov: 46 },
  ]);

  return {
    update(t) { disc.rot = [0, 0, t * 1.9]; },
    overlay(ctx, t, Wd, Hd) {
      const pr = projector(S);
      const y = Hd * 0.115;
      pill(ctx, Wd * 0.24, y, Wd * 0.26, Hd * 0.058, { fill: 'rgba(28,20,10,0.55)', stroke: 'rgba(240,220,180,0.5)' });
      txt(ctx, '1884', Wd * 0.24, y, Wd * 0.042, { color: '#ffeccb', tracking: 3 });
      const q = pr(t, [-0.6, 1.95, -0.78]);
      if (q.x > 0.14 && q.x < 0.86) label3d(ctx, q, 'PAUL NIPKOW', { size: Hd * 0.016, W: Wd, H: Hd });
    },
  };
}
