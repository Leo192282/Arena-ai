// S00 — Kamar Leo malam. Leo ngobrol sama HP, NEX keluar dari layar, Buku Waktu dibuka.
import { makeNex, iconSprite, txt, pill, cutsAt } from './lib/common.js';
import { LEO_STYLE, leoRoom, bukuWaktu } from './lib/leo.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#0a0f1e', bottom: '#1a2340' },
    ambient: 0.95, sunDir: [-0.35, 0.8, 0.5], lightColor: '#ffd9a8', shadow: 0.24,
  },
  camera: { handheld: { amp: 0.02, rot: 0.28, freq: 0.3 }, defaults: { fov: 42 } },
  grade: { tint: '#7fa6d8', amount: 0.08, vignette: 0.34 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  const P = S.props;

  leoRoom(W, P, { night: true });

  const leo = W.character({
    id: 'leo', pos: [-0.4, 0, 0.5], yaw: 8, height: 1.72,
    style: LEO_STYLE,
  });
  leo.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: 1.2, pose: 'holdUp', blend: 0.3 },
    { t: 4.0, pose: 'point', blend: 0.3 },
    { t: 7.4, pose: 'wave', blend: 0.3 },
    { t: 10.6, pose: 'think', blend: 0.35 },
    { t: 14.2, pose: 'shrug', blend: 0.35 },
    { t: 17.8, pose: 'reach', blend: 0.3 },
  ]);
  leo.face([
    { t: 0, eyes: 'happy', mouth: 'smile', look: [0.2, 0] },
    { t: 4.0, eyes: 'normal', mouth: 'open', look: [-0.1, 0.15] },
    { t: 7.4, eyes: 'happy', mouth: 'grin', look: [0.6, 0.05] },
    { t: 10.6, eyes: 'wide', mouth: 'o', brows: 'raised', look: [0, 0.1] },
    { t: 14.4, eyes: 'normal', mouth: 'smirk', look: [0.3, 0] },
    { t: 17.9, eyes: 'star', mouth: 'grin', look: [-0.4, -0.2] },
  ]);
  // HP di tangan kanan
  leo.hold = [{ hand: 'R', draw: (ctx) => {
    ctx.save(); ctx.scale(0.1, 0.1);
    ctx.fillStyle = '#1c2130'; ctx.beginPath(); ctx.roundRect(-0.42, -0.85, 0.84, 1.7, 0.16); ctx.fill();
    ctx.fillStyle = '#79e0ff'; ctx.fillRect(-0.34, -0.72, 0.68, 1.42);
    ctx.fillStyle = 'rgba(255,255,255,0.9)'; ctx.fillRect(-0.24, -0.5, 0.48, 0.09); ctx.fillRect(-0.24, -0.3, 0.34, 0.09);
    ctx.restore();
  } }];

  // NEX: keluar dari layar HP lalu melayang di samping Leo
  const nex = makeNex(W, { id: 'nex', pos: [-0.2, 1.2, 0.7], size: 0.62, st: { bright: 0.3, mood: 'flat', glow: 0.15, ant: 0.2, blink: 0.8 } });

  const book = bukuWaktu(W, { pos: [0.62, 1.1, -1.3], size: 0.5, st: { open: 0, glow: 0 } });

  // ikon kemampuan melayang
  const icons = ['text', 'image', 'video'].map((k, i) => iconSprite(W, k, [-1.5 + i * 1.0, 2.05 + (i % 2) * 0.08, -1.1], { size: 0.44, color: ['#ffd23f', '#5ad1ff', '#ff8ac0'][i], id: 'ic' + i }));

  // berkas cahaya dari buku
  const beam = W.sprite({
    id: 'beam', pos: [0.62, 1.75, -1.28], size: [0.9, 2.0], anchor: 'center', layer: 3, opacity: 0,
    draw: (ctx) => {
      const g = ctx.createLinearGradient(0, -1.0, 0, 1.0);
      g.addColorStop(0, 'rgba(140,225,255,0)');
      g.addColorStop(0.45, 'rgba(140,225,255,0.55)');
      g.addColorStop(1, 'rgba(190,240,255,0.05)');
      ctx.fillStyle = g;
      ctx.beginPath(); ctx.moveTo(-0.06, -1.0); ctx.lineTo(0.06, -1.0); ctx.lineTo(0.4, 1.0); ctx.lineTo(-0.4, 1.0); ctx.closePath(); ctx.fill();
    },
  });

  const tNex = at('NEX');
  const tBuka = at('buka');

  /* kamera */
  cutsAt(cam, [
    { t: 0, pos: [0.35, 1.62, 4.3], target: [-0.3, 0.95, 0.35], fov: 46 },
    { t: 6.0, pos: [0.6, 1.64, 3.7], target: [0.0, 1.10, 0.5], fov: 44 },
    { t: tNex + 0.4, cut: true, pos: [1.55, 1.68, 3.55], target: [0.15, 1.28, 0.62], fov: 44 },
    { t: 13.5, cut: true, pos: [0.15, 1.62, 3.5], target: [-0.3, 1.05, 0.45], fov: 44 },
    { t: tBuka + 0.5, cut: true, pos: [1.34, 1.72, 3.60], target: [0.45, 1.10, -1.20], fov: 48 },
    { t: duration + 0.3, pos: [1.05, 1.60, 2.70], target: [0.5, 1.16, -1.25], fov: 46 },
  ]);

  const tAkhir = duration - 0.55;

  let flash = 0;
  return {
    update(t) {
      // NEX muncul dari HP, lalu melayang naik
      const p = S.prog(t, tNex - 0.15, tNex + 1.5, 'outCubic');
      nex.obj.pos = [-0.2 + 0.75 * p, 1.12 + 0.28 * p + Math.sin(t * 1.6) * 0.03, 0.62 - 0.15 * p];
      nex.shadow.pos = [nex.obj.pos[0], 0.012, nex.obj.pos[2]];
      nex.st.bright = 0.22 + 0.5 * p + 0.1 * Math.sin(t * 2.1) * p;
      nex.st.glow = 0.1 + 0.35 * p;
      nex.st.ant = 0.25 + 0.3 * p;
      nex.st.blink = Math.max(0, Math.sin(t * 0.9) > 0.96 ? 1 : 0);
      nex.st.mood = t > 7.4 ? 'smile' : 'flat';
      nex.obj.visible = t > tNex - 0.2;

      // gag: NEX sempat membesar saat "ngambil alih dunia", lalu mengecil lagi
      const tDun = at('dunia');
      const gs = 1 + 0.95 * S.envelope(t, tDun - 0.25, tDun + 1.6, 0.35, 0.55);
      nex.obj.scale = [gs, gs, gs];

      // ikon kemampuan muncul saat "bantu nulis, bikin gambar, sampai video"
      const t3 = at('nulis', 1, 'start');
      icons.forEach((ic, i) => {
        const q = S.prog(t, t3 + i * 0.85, t3 + i * 0.85 + 0.5, 'outBack');
        ic.scale = [0.001 + 0.36 * q, 0.001 + 0.36 * q, 1];
        ic.pos = [-1.5 + i * 1.0, 2.05 + (i % 2) * 0.08 + Math.sin(t * 2 + i) * 0.05, -1.1 + 0.1 * Math.sin(t + i)];
        ic.opacity = q;
      });

      // buku terbuka + berkas cahaya
      const b = S.prog(t, tBuka - 0.2, tBuka + 0.9, 'outCubic');
      book.st.open = b;
      book.st.glow = b;
      beam.opacity = Math.max(0, b - 0.35);
      beam.scale = [0.6 + 0.5 * b, 1, 1];
      flash = S.prog(t, tAkhir - 0.3, tAkhir + 0.4, 'inCubic');
    },
    overlay(ctx, t, Wd, Hd) {
      // label kecil "AI" di layar HP
      if (t < tNex + 0.6) {
        const a = S.envelope(t, 3.6, 3.9, 0.35, 0.5);
        pill(ctx, Wd * 0.5, Hd * 0.2, Wd * 0.26, Hd * 0.036, { fill: 'rgba(10,20,34,0.62)', stroke: 'rgba(120,225,255,0.5)', });
        txt(ctx, 'AI · NEX', Wd * 0.5, Hd * 0.2, Wd * 0.026, { color: '#9feaff', alpha: a, tracking: 2 });
      }
      if (flash > 0) {
        ctx.save(); ctx.globalAlpha = flash * 0.62;
        const g = ctx.createRadialGradient(Wd * 0.5, Hd * 0.62, 0, Wd * 0.5, Hd * 0.62, Wd * 0.8);
        g.addColorStop(0, '#e8fbff'); g.addColorStop(0.5, '#8fd8ff'); g.addColorStop(1, 'rgba(90,180,255,0)');
        ctx.fillStyle = g; ctx.fillRect(0, 0, Wd, Hd); ctx.restore();
      }
    },
  };
}
