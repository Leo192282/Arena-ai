// S00 — HOOK: "LUBANG KECIL INI..." close-up jendela, penumpang mengamati.
import { cabin } from './lib/aircraft.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#0a1622', bottom: '#16283a' },
    ambient: 0.72,
    sunDir: [-0.5, 0.7, 0.4],
    lightColor: '#dfeaf7',
    shadow: 0.3,
  },
  grade: { tint: '#8fb8d8', amount: 0.1, vignette: 0.44 },
};

export default function (S) {
  const { W, cam, duration } = S;

  cabin(W, S.props, { windowZ: 0, seatColor: '#3f5170' });
  W.light({ pos: [0, 2.2, 0], color: '#fff0d6', radius: 4.2, intensity: 0.55 });
  W.light({ pos: [-1.4, 1.2, 0.2], color: '#bfe6ff', radius: 1.6, intensity: 0.8 });

  // lubang kecil pada lapisan dalam jendela
  const hole = W.cylinder({ pos: [-1.555, 1.22, 0.26], r: 0.028, h: 0.05, rot: [0, 0, 90], color: '#1d2a36', sides: 14 });
  hole.update = () => {};
  W.updaters.push(hole);

  const pax = W.character({
    id: 'pax', pos: [-1.05, 0, 1.55], yaw: -95, height: 1.72,
    style: { shirt: '#2f4a6b', hair: 'side', hairColor: '#2b1f16', skin: '#e0b088', body: 'shirt' },
  });
  pax.act([
    { t: 0, pose: 'think', blend: 0 },
    { t: 1.1, pose: 'pointUp', blend: 0.3 },
    { t: 2.3, pose: 'surprised', blend: 0.3 },
    { t: 3.4, pose: 'scared', blend: 0.35 },
  ]);
  pax.face([
    { t: 0, eyes: 'wide', mouth: 'o', brows: 'raised', look: [-0.6, 0.05] },
    { t: 1.2, eyes: 'wide', mouth: 'open', brows: 'worried' },
    { t: 2.6, eyes: 'scared', mouth: 'scream', brows: 'worried', look: [-0.7, 0] },
  ]);
  pax.turn([{ t: 0, v: -92 }, { t: 1.6, v: -70 }, { t: 3.0, v: -100 }]);

  // kamera: snap zoom cepat di 0,4 dtk (hook) lalu dorong ke lubang
  cam.at(0, { pos: [1.45, 1.75, 3.0], target: [-1.2, 1.1, 0.05], fov: 46 });
  cam.at(0.45, { pos: [1.30, 1.66, 2.85], target: [-1.32, 1.12, 0.05], fov: 44, ease: 'outCubic' });
  cam.at(1.9, { pos: [0.35, 1.45, 1.95], target: [-1.5, 1.17, 0.12], fov: 38, ease: 'inOutCubic' });
  cam.at(3.15, { pos: [0.30, 1.26, 1.52], target: [-1.545, 1.205, 0.20], fov: 30, ease: 'inOutCubic' });
  cam.hold(3.15, 0.2);
  cam.at(6.5, { pos: [0.55, 1.31, 1.35], target: [-1.548, 1.204, 0.20], fov: 29, ease: 'inOutSine' });

  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      // scrim atas
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.26);
      g.addColorStop(0, 'rgba(6,14,22,0.86)');
      g.addColorStop(1, 'rgba(6,14,22,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, Wd, H * 0.26);

      const txt = (x, y, s, size, color, weight = 800, align = 'center') => {
        ctx.font = `${weight} ${Wd * size}px Poppins, Arial, sans-serif`;
        ctx.textAlign = align;
        ctx.textBaseline = 'middle';
        ctx.fillStyle = color;
        ctx.fillText(s, x, y);
      };

      // baris 1: pertanyaan pemicu (langsung, 0–1,8 dtk)
      if (t < 1.85) {
        const p = Math.min(1, t / 0.35);
        ctx.save();
        ctx.globalAlpha = p;
        ctx.fillStyle = 'rgba(255,210,63,0.16)';
        ctx.fillRect(Wd * 0.06, H * 0.075, Wd * 0.88, H * 0.055);
        txt(Wd * 0.5, H * 0.102, 'PERNAH LIHAT LUBANG KECIL INI?', 0.041, '#ffd23f');
        ctx.restore();
      }
      // baris 2: tegangan cerita
      if (t >= 1.6 && t < 3.2) {
        txt(Wd * 0.5, H * 0.075, 'JANGAN SALAH KIRA', 0.030, '#ffffff', 700);
        txt(Wd * 0.5, H * 0.115, 'LUBANG INI MENYELAMATKAN JENDELA', 0.036, '#ffd23f');
      }
      // cincin penanda lubang (kamera sudah dekat jendela)
      if (t > 3.25) {
        const p = Math.min(1, (t - 3.25) / 0.4);
        const rr2 = Wd * (0.075 + 0.006 * Math.sin((t - 3.25) * 6));
        ctx.save();
        ctx.globalAlpha = p;
        ctx.strokeStyle = '#ffd23f';
        ctx.lineWidth = Wd * 0.006;
        ctx.beginPath();
        ctx.arc(Wd * 0.505, H * 0.485, rr2, 0, Math.PI * 2);
        ctx.stroke();
        ctx.globalAlpha = p * 0.5;
        ctx.beginPath();
        ctx.arc(Wd * 0.505, H * 0.485, rr2 * 1.55, 0, Math.PI * 2);
        ctx.stroke();
        ctx.restore();
      }
      // tag seri
      if (t > 3.2) {
        ctx.save();
        ctx.globalAlpha = Math.min(1, (t - 3.2) / 0.4);
        txt(Wd * 0.5, H * 0.085, 'FAKTA DI BALIK JENDELA', 0.036, '#ffffff');
        txt(Wd * 0.5, H * 0.118, 'episode 01 · bleed hole', 0.022, '#9fd0ee', 600);
        ctx.restore();
      }
    },
  };
}
