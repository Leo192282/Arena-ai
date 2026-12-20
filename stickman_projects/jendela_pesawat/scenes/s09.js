// S09 — Penutup: lubang kecil yang menjaga pandangan tetap jernih. Sumber: Smithsonian & Airbus.
import { cabin, label } from './lib/aircraft.js';
import { BEATS as b, local } from './lib/beats.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#0b1a2a', bottom: '#1b3146' },
    ambient: 0.8,
    sunDir: [-0.4, 0.75, 0.45],
    lightColor: '#e8f1fb',
    shadow: 0.24,
  },
  grade: { tint: '#9dc3e0', amount: 0.08, vignette: 0.38 },
};

const START = 73.63;

export default function (S) {
  const { W, cam, at, duration } = S;

  cabin(W, S.props, { windowZ: 0, seatColor: '#3f5170' });
  W.light({ pos: [0, 2.2, 0], color: '#fff3dd', radius: 4.5, intensity: 0.7 });

  // (tanpa awan 3D: kamera sempat tembus bola awan — cukup panel jendela gelap)

  const pax = W.character({
    id: 'pax', pos: [-0.98, 0, 0.25], yaw: -82, height: 1.72,
    style: { shirt: '#2f4a6b', hair: 'side', hairColor: '#2b1f16', skin: '#e0b088', body: 'shirt' },
  });
  pax.act([
    { t: 0, pose: 'think', blend: 0 },
    { t: 1.0, pose: 'stand', blend: 0.35 },
    { t: 2.4, pose: 'pointUp', blend: 0.3 },
    { t: local(b.kerusakan, START), pose: 'shrug', blend: 0.35 },
    { t: local(b.jernih, START) - 0.4, pose: 'cheer', blend: 0.4 },
    { t: local(b.jernih, START) + 1.2, pose: 'wave', blend: 0.35 },
  ]);
  pax.face([
    { t: 0, eyes: 'normal', mouth: 'flat', brows: 'worried', look: [-0.5, 0.1] },
    { t: 1.1, eyes: 'wide', mouth: 'smile', brows: 'raised' },
    { t: local(b.kerusakan, START), eyes: 'happy', mouth: 'smile', brows: 'flat' },
    { t: local(b.jernih, START) - 0.4, eyes: 'happy', mouth: 'grin', brows: 'raised' },
  ]);
  pax.turn([{ t: 0, v: -82 }, { t: 2.6, v: -58 }, { t: local(b.kerusakan, START) + 0.4, v: -46 }]);
  pax.reach([{ hand: 'L', target: [-1.6, 1.15, 0.1], from: 0.4, to: local(b.kerusakan, START) + 0.4 }]);

  cam.at(0, { pos: [1.45, 1.72, 3.95], target: [-0.8, 1.02, 0.5], fov: 44 });
  cam.at(2.0, { pos: [1.3, 1.62, 3.35], target: [-1.05, 1.06, 0.4], fov: 43, ease: 'inOutSine' });
  cam.at(local(b.kerusakan, START) + 0.3, { pos: [1.3, 1.55, 2.95], target: [-1.2, 1.1, 0.35], fov: 41, ease: 'inOutCubic' });
  cam.at(duration, { pos: [1.35, 1.5, 3.05], target: [-1.2, 1.12, 0.35], fov: 40 });

  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      if (t > 0.5) label(ctx, 0.5, 0.135, 'bukan kerusakan', { size: 0.040, color: '#ffffff' });
      if (t > local(b.jernih, START) - 0.8) label(ctx, 0.5, 0.185, 'bagian kecil yang menjaga pandangan', { size: 0.026, color: '#ffd23f' });
      if (t > local(b.jernih, START)) {
        const p = Math.min(1, (t - local(b.jernih, START)) / 0.35);
        ctx.save();
        ctx.globalAlpha = p;
        const bh = H * 0.115, by = H * 0.885;
        ctx.fillStyle = 'rgba(255,210,63,0.16)';
        ctx.strokeStyle = 'rgba(255,210,63,0.9)';
        ctx.lineWidth = Wd * 0.004;
        ctx.beginPath();
        ctx.roundRect ? ctx.roundRect(Wd * 0.07, by, Wd * 0.86, bh, Wd * 0.03) : ctx.rect(Wd * 0.07, by, Wd * 0.86, bh);
        ctx.fill();
        ctx.stroke();
        ctx.restore();
        label(ctx, 0.5, 0.905, 'BARU TAHU FUNGSINYA?', { size: 0.034, color: '#ffd23f' });
        label(ctx, 0.5, 0.952, 'TULIS DI KOMENTAR', { size: 0.030, color: '#ffffff' });
      }
      if (t > local(b.jernih, START) + 0.8) label(ctx, 0.5, 0.868, 'Sumber: Smithsonian · Airbus', { size: 0.017, color: '#cfe9ff', bg: null });
    },
  };
}
