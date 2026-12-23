// S00 (Adegan 1) — Kamar Leo: TV modern & TV tabung, lalu Buku Waktu dibuka.
// Tiga sudut kamera: depan, serong 45°, agak tinggi.
import { makeNex, txt, pill, cutsAt } from './lib/common.js';
import { LEO_STYLE, leoRoom, bukuWaktu } from './lib/leo.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#0a1226', bottom: '#1c2742' },
    ambient: 0.95, sunDir: [-0.35, 0.85, 0.45], lightColor: '#ffd9a8', shadow: 0.26,
  },
  camera: { handheld: { amp: 0.012, rot: 0.2, freq: 0.28 }, defaults: { fov: 44 } },
  grade: { tint: '#8fb4e0', amount: 0.06, vignette: 0.3 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;

  const r = P.room(W, { w: 5.4, d: 5.0, h: 2.85, wall: '#2c3a55', floor: '#4a3f52', floorStyle: 'wood', ceiling: '#1b2233' });
  P.windowOn(W, r.back, { x: -1.0, y: 1.55, size: [1.45, 1.15], sky: ['#0a1330', '#1c3a63'], moon: true });

  // ---- TV MODERN (layar tipis di dinding kiri)
  W.box({ pos: [-1.42, 1.12, -2.18], size: [1.58, 0.94, 0.07], color: '#12161d' });
  const modern = W.sprite({
    id: 'tvModern', pos: [-1.42, 1.12, -2.12], size: [1.46, 0.84], mode: 'fixed', layer: 1, texRes: 768,
    draw: (ctx, t) => {
      const w = 1.46, h = 0.84;
      const g = ctx.createLinearGradient(0, -h, 0, 0);
      g.addColorStop(0, '#123a5c'); g.addColorStop(1, '#0d1c2c');
      ctx.fillStyle = g; ctx.fillRect(-w / 2, -h, w, h);
      // bar atas ala smart TV
      ctx.fillStyle = 'rgba(255,255,255,0.14)';
      ctx.beginPath(); ctx.roundRect(-w * 0.44, -h * 0.86, w * 0.34, h * 0.1, 0.02); ctx.fill();
      // deretan kartu film
      for (let i = 0; i < 4; i++) {
        const x = -w * 0.44 + i * w * 0.225;
        const y = -h * 0.66 + Math.sin(t * 0.8 + i) * 0.01;
        ctx.fillStyle = ['#c0533f', '#2a7a8c', '#8a5fae', '#4c8a52'][i];
        ctx.beginPath(); ctx.roundRect(x, y, w * 0.18, h * 0.44, 0.025); ctx.fill();
        ctx.fillStyle = 'rgba(255,255,255,0.3)';
        ctx.beginPath(); ctx.roundRect(x + w * 0.025, y + h * 0.32, w * 0.13, h * 0.06, 0.012); ctx.fill();
      }
      // garis bawah (progress)
      ctx.fillStyle = 'rgba(120,225,255,0.55)';
      ctx.fillRect(-w * 0.44, -h * 0.12, w * 0.4 * (0.4 + 0.3 * Math.sin(t * 0.5)), h * 0.02);
    },
  });

  // ---- TV TABUNG (kotak tebal di kanan)
  W.box({ pos: [1.32, 0.6, -1.55], size: [0.98, 0.86, 0.66], color: '#6b5a48' });
  W.box({ pos: [1.32, 0.08, -1.42], size: [1.12, 0.12, 0.7], color: '#3c3228' });
  const crt = W.sprite({
    id: 'tvCrt', pos: [1.24, 0.64, -1.16], size: [0.62, 0.48], mode: 'fixed', layer: 1, texRes: 512,
    draw: (ctx, t) => {
      const w = 0.62, h = 0.48;
      ctx.fillStyle = '#0b1410'; ctx.fillRect(-w / 2, -h, w, h);
      for (let i = 0; i < 9; i++) {
        const y = -h + (i + 0.5) * (h / 9);
        const wob = Math.sin(t * 3 + i * 0.9) * 0.014;
        ctx.fillStyle = i % 3 === 0 ? 'rgba(210,240,230,0.6)' : 'rgba(180,220,210,0.32)';
        ctx.fillRect(-w / 2 + 0.02 + wob, y, w - 0.04, h / 26);
      }
      ctx.fillStyle = 'rgba(255,255,255,0.07)';
      for (let i = 0; i < 3; i++) ctx.fillRect(-w / 2, -h + ((t * 0.35 + i * 0.33) % 1) * h, w, 0.012);
      ctx.strokeStyle = '#2a231b'; ctx.lineWidth = 0.03;
      ctx.beginPath(); ctx.roundRect(-w / 2, -h, w, h, 0.12); ctx.stroke();
    },
  });

  // kenop TV tabung
  W.box({ pos: [1.8, 0.6, -1.52], size: [0.06, 0.06, 0.04], color: '#241d16' });
  W.box({ pos: [1.8, 0.46, -1.52], size: [0.06, 0.06, 0.04], color: '#241d16' });

  // meja kecil + Buku Waktu
  P.table(W, { pos: [0.25, 0, -0.75], size: [1.1, 0.7, 0.66], color: '#8a6640' });
  const book = bukuWaktu(W, { pos: [0.25, 0.735, -0.72], size: 0.38, st: { open: 0, glow: 0, rot: -0.3 } });

  // berkas cahaya dari buku (transisi ke 1884)
  const beam = W.sprite({
    id: 'beam', pos: [0.25, 1.7, -0.72], size: [0.9, 2.0], anchor: 'center', layer: 3, opacity: 0,
    draw: (ctx) => {
      const g = ctx.createLinearGradient(0, -1.0, 0, 1.0);
      g.addColorStop(0, 'rgba(140,225,255,0)');
      g.addColorStop(0.45, 'rgba(150,230,255,0.5)');
      g.addColorStop(1, 'rgba(190,240,255,0.05)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-0.05, -1.0); ctx.lineTo(0.05, -1.0); ctx.lineTo(0.34, 1.0); ctx.lineTo(-0.34, 1.0); ctx.closePath(); ctx.fill();
    },
  });

  // ---- LEO (gaya terkunci)
  const leo = W.character({ id: 'leo', pos: [-0.55, 0, 0.45], yaw: 10, height: 1.72, style: LEO_STYLE });
  const tBuka = at('cakram');
  leo.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: at('tipis') - 0.2, pose: 'pointUp', blend: 0.3 },
    { t: at('streaming') + 0.3, pose: 'holdUp', blend: 0.3 },
    { t: at('datar') - 0.2, pose: 'shrug', blend: 0.3 },
    { t: tBuka - 0.8, pose: 'reach', blend: 0.4 },
    { t: tBuka + 0.6, pose: 'point', blend: 0.4 },
  ]);
  leo.face([
    { t: 0, eyes: 'happy', mouth: 'smile', look: [0.1, 0] },
    { t: at('tipis'), eyes: 'normal', mouth: 'open', look: [-0.4, 0.1] },
    { t: at('datar'), eyes: 'wide', mouth: 'smirk', look: [0.3, 0] },
    { t: tBuka, eyes: 'star', mouth: 'grin', look: [0.2, -0.3] },
  ]);

  // ---- kamera: tiga sudut (depan, serong 45°, agak tinggi)
  cutsAt(cam, [
    { t: 0, pos: [0.15, 1.52, 4.35], target: [-0.1, 1.02, -0.85], fov: 46 },
    { t: at('streaming') - 0.3, cut: true, pos: [2.95, 1.55, 3.05], target: [0.0, 1.0, -1.0], fov: 44 },
    { t: at('datar') + 0.2, cut: true, pos: [1.75, 2.9, 3.45], target: [-0.6, 0.85, -1.0], fov: 52 },
    { t: at('cakram') - 1.4, cut: true, pos: [1.15, 1.62, 4.9], target: [-0.1, 1.0, -0.85], fov: 46 },
    { t: duration + 0.4, cut: true, pos: [0.55, 1.5, 3.3], target: [-0.15, 1.0, -1.0], fov: 44 },
  ]);

  const tEnd = duration - 0.5;
  let fade = 0;
  return {
    update(t) {
      const b = S.prog(t, tBuka - 0.2, tBuka + 1.1, 'outCubic');
      book.st.open = b; book.st.glow = b;
      beam.opacity = Math.max(0, b - 0.4) * 0.9;
      beam.scale = [0.6 + 0.6 * b, 1, 1];
      fade = S.prog(t, tEnd - 0.6, tEnd + 0.3, 'inCubic');
      modern.scale = [1, 1, 1];
      crt.scale = [1, 1, 1];
    },
    overlay(ctx, t, Wd, Hd) {
      if (fade > 0.01) {
        ctx.save(); ctx.globalAlpha = fade * 0.85;
        const g = ctx.createRadialGradient(Wd * 0.5, Hd * 0.55, 0, Wd * 0.5, Hd * 0.55, Wd * 0.9);
        g.addColorStop(0, '#eaf9ff'); g.addColorStop(0.55, '#8fd8ff'); g.addColorStop(1, 'rgba(90,180,255,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, Wd, Hd); ctx.restore();
      }
    },
  };
}
