// S06 (Adegan 7) — menuju TV modern: tabung → layar datar → smart TV.
// Tiga TV berjajar di satu lemari rendah, Leo di kiri depan.
import { txt, pill, projector, label3d, cutsAt } from './lib/common.js';
import { LEO_STYLE } from './lib/leo.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#20283a', bottom: '#323c50' },
    ambient: 0.98, sunDir: [0.2, 0.9, 0.45], lightColor: '#eef6ff', shadow: 0.22,
  },
  camera: { handheld: { amp: 0.01, rot: 0.18, freq: 0.3 }, defaults: { fov: 46 } },
  grade: { tint: '#b9c8dc', amount: 0.05, vignette: 0.26 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;
  P.room(W, { w: 6.4, d: 5.2, h: 3.0, wall: '#38424f', floor: '#4b4740', floorStyle: 'wood', ceiling: '#2a303a' });
  W.light({ pos: [0.2, 2.3, 0.9], color: '#f2f8ff', radius: 4.6, intensity: 0.7 });

  // lemari rendah tempat tiga TV
  W.box({ pos: [0.25, 0.25, -1.85], size: [3.3, 0.5, 0.55], color: '#2b323b' });
  W.box({ pos: [0.25, 0.52, -1.85], size: [3.34, 0.05, 0.6], color: '#3a4350' });

  // ---- 1) TV TABUNG
  W.box({ pos: [-1.15, 0.85, -1.85], size: [0.85, 0.7, 0.6], color: '#6b5a48' });
  W.box({ pos: [-1.15, 0.55, -1.72], size: [0.92, 0.06, 0.66], color: '#3c3228' });
  W.box({ pos: [-0.72, 0.86, -1.72], size: [0.05, 0.4, 0.04], color: '#241d16' });
  const crt = W.sprite({
    id: 'crtM', pos: [-1.24, 0.88, -1.54], size: [0.54, 0.42], mode: 'fixed', layer: 1, texRes: 384,
    draw: (ctx, t) => {
      const w = 0.54, h = 0.42;
      ctx.fillStyle = '#0b1014'; ctx.fillRect(-w / 2, -h, w, h);
      for (let i = 0; i < 8; i++) {
        ctx.fillStyle = i % 2 ? 'rgba(190,210,220,0.35)' : 'rgba(150,180,200,0.5)';
        ctx.fillRect(-w / 2 + 0.03, -h + (i + 0.5) * (h / 8), w - 0.06, h / 22);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.08)';
      ctx.fillRect(-w / 2, -h + ((t * 0.45) % 1) * h, w, 0.012);
      ctx.strokeStyle = '#2a231b'; ctx.lineWidth = 0.028;
      ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 0.1); ctx.stroke();
    },
  });

  // ---- 2) LAYAR DATAR (LCD/LED)
  W.box({ pos: [0.25, 1.05, -1.95], size: [1.1, 0.66, 0.05], color: '#14181e' });
  W.box({ pos: [0.25, 0.72, -1.87], size: [0.1, 0.32, 0.1], color: '#22272e' });
  W.box({ pos: [0.25, 0.56, -1.87], size: [0.44, 0.05, 0.26], color: '#22272e' });
  const flat = W.sprite({
    id: 'flatM', pos: [0.25, 1.05, -1.91], size: [1.02, 0.58], mode: 'fixed', layer: 1, texRes: 640,
    draw: (ctx, t) => {
      const w = 1.02, h = 0.58;
      const g = ctx.createLinearGradient(0, -h, 0, 0);
      g.addColorStop(0, '#123a5a'); g.addColorStop(1, '#0a1622');
      ctx.fillStyle = g; ctx.fillRect(-w / 2, -h, w, h);
      for (let i = 0; i < 3; i++) {
        ctx.fillStyle = ['#2f7f9e', '#8a5fa0', '#3f8a5f'][i];
        ctx.beginPath(); ctx.roundRect(-w * 0.42 + i * w * 0.29, -h * 0.62, w * 0.24, h * 0.4, 0.02); ctx.fill();
      }
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(-w * 0.42, -h * 0.16, w * 0.84 * (0.5 + 0.2 * Math.sin(t * 0.7)), h * 0.03);
    },
  });

  // ---- 3) SMART TV (bilah aplikasi + streaming)
  W.box({ pos: [1.7, 1.12, -1.95], size: [1.2, 0.72, 0.05], color: '#101418' });
  W.box({ pos: [1.7, 0.76, -1.87], size: [0.1, 0.36, 0.1], color: '#1c2127' });
  W.box({ pos: [1.7, 0.56, -1.87], size: [0.46, 0.05, 0.26], color: '#1c2127' });
  const smart = W.sprite({
    id: 'smartM', pos: [1.7, 1.12, -1.91], size: [1.12, 0.65], mode: 'fixed', layer: 1, texRes: 640,
    draw: (ctx, t) => {
      const w = 1.12, h = 0.65;
      const g = ctx.createLinearGradient(0, -h, 0, 0);
      g.addColorStop(0, '#10283e'); g.addColorStop(1, '#070e16');
      ctx.fillStyle = g; ctx.fillRect(-w / 2, -h, w, h);
      const apps = ['#d9534f', '#3f9e6a', '#3a7fbf', '#c9a23a', '#a05fb8'];
      apps.forEach((c, i) => {
        const x = -w * 0.44 + i * w * 0.105;
        ctx.fillStyle = c;
        ctx.beginPath(); ctx.roundRect(x, -h * 0.86, w * 0.085, h * 0.16, 0.015); ctx.fill();
      });
      ctx.fillStyle = 'rgba(90,209,255,0.25)';
      ctx.beginPath(); ctx.roundRect(-w * 0.44, -h * 0.62, w * 0.56, h * 0.42, 0.02); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.85)';
      ctx.beginPath(); ctx.moveTo(-w * 0.2, -h * 0.48); ctx.lineTo(-w * 0.09, -h * 0.41); ctx.lineTo(-w * 0.2, -h * 0.34); ctx.closePath(); ctx.fill();
      ctx.strokeStyle = 'rgba(120,225,255,0.75)'; ctx.lineWidth = 0.012;
      for (let i = 1; i <= 3; i++) { ctx.beginPath(); ctx.arc(w * 0.3, -h * 0.38, 0.03 * i + 0.01, -0.9, 0.9); ctx.stroke(); }
      ctx.fillStyle = 'rgba(255,255,255,0.12)';
      ctx.fillRect(-w * 0.44, -h * 0.12, w * 0.88 * (0.45 + 0.25 * Math.sin(t * 0.6)), h * 0.02);
    },
  });

  // LEO di kiri depan, menunjuk tiap TV
  const leo = W.character({ id: 'leo', pos: [-1.75, 0, -0.9], yaw: 28, height: 1.72, style: LEO_STYLE });
  leo.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: at('tabung') - 0.2, pose: 'point', blend: 0.35 },
    { t: at('datar') - 0.2, pose: 'pointUp', blend: 0.35 },
    { t: at('smart') - 0.2, pose: 'holdUp', blend: 0.35 },
    { t: at('program') - 0.2, pose: 'stand', blend: 0.4 },
  ]);
  leo.face([
    { t: 0, eyes: 'normal', mouth: 'smile', look: [0.3, 0] },
    { t: at('datar'), eyes: 'happy', mouth: 'open', look: [0.3, -0.1] },
    { t: at('smart'), eyes: 'star', mouth: 'grin', look: [0.3, 0.1] },
  ]);

  cutsAt(cam, [
    { t: 0, pos: [-1.0, 1.35, 3.6], target: [-1.1, 0.95, -1.8], fov: 46 },
    { t: 1.5, cut: true, pos: [-1.2, 1.2, 2.6], target: [-1.5, 0.95, -1.85], fov: 46 },
    { t: 4.4, cut: true, pos: [0.25, 1.35, 2.5], target: [0.25, 1.05, -1.95], fov: 40 },
    { t: 6.7, cut: true, pos: [1.7, 1.35, 2.85], target: [1.7, 1.12, -1.95], fov: 40 },
    { t: 10.4, cut: true, pos: [-0.45, 1.58, 4.75], target: [0.3, 1.05, -1.75], fov: 56 },
    { t: 15.0, cut: true, pos: [0.3, 1.72, 7.9], target: [0.25, 1.0, -1.85], fov: 58 },
    { t: duration + 0.4, pos: [0.3, 1.7, 7.0], target: [0.25, 1.0, -1.8], fov: 58 },
  ]);

  return {
    update(t) { crt.scale = flat.scale = smart.scale = [1, 1, 1]; },
    overlay(ctx, t, Wd, Hd) {
      const pr = projector(S);
      const y = Hd * 0.115;
      pill(ctx, Wd * 0.28, y, Wd * 0.34, Hd * 0.058, { fill: 'rgba(10,18,28,0.6)', stroke: 'rgba(170,215,255,0.5)' });
      txt(ctx, 'LAYAR TIPIS · SMART TV', Wd * 0.28, y, Wd * 0.028, { color: '#dceeff' });
      const q = pr(t, [1.7, 1.86, -1.91]);
      if (q.x > 0.14 && q.x < 0.86) label3d(ctx, q, 'SMART TV', { size: Hd * 0.014, W: Wd, H: Hd, bg: '#e8f6ff', border: '#2f6b8f' });
    },
  };
}
