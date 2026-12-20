// S00 — HOOK: penumpang mengamati lubang kecil di jendela pesawat (close-up sinematik).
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

  // penumpang (dari punggung, mengamati jendela)
  const pax = W.character({
    id: 'pax', pos: [-0.72, 0.30, 0.05], yaw: -88, height: 1.72,
    style: { shirt: '#2f4a6b', hair: 'side', hairColor: '#2b1f16', skin: '#e0b088', body: 'shirt' },
  });
  pax.act([{ t: 0, pose: 'sit' }, { t: 1.2, pose: 'sit' }]);
  pax.face([{ t: 0, eyes: 'normal', mouth: 'flat', look: [-0.6, 0.05] }]);
  pax.reach([{ hand: 'L', target: [-1.56, 1.16, 0.2], from: 1.4, to: duration }]);

  cam.at(0, { pos: [1.25, 1.62, 2.75], target: [-1.45, 1.14, 0.05], fov: 43 });
  cam.at(2.2, { pos: [0.05, 1.38, 1.75], target: [-1.5, 1.18, 0.15], fov: 37, ease: 'inOutCubic' });
  cam.at(duration, { pos: [-0.45, 1.30, 1.30], target: [-1.56, 1.2, 0.2], fov: 31, ease: 'inOutSine' });
  hole.update = (t, o) => { o.scale = [1, 1, 1]; };
  W.updaters.push(hole);

  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      const a = Math.min(1, t / 0.5);
      ctx.save();
      const g = ctx.createLinearGradient(0, 0, 0, H * 0.20);
      g.addColorStop(0, 'rgba(6,14,22,0.82)');
      g.addColorStop(1, 'rgba(6,14,22,0)');
      ctx.fillStyle = g;
      ctx.fillRect(0, 0, Wd, H * 0.20);
      ctx.globalAlpha = a * 0.95;
      ctx.shadowColor = 'rgba(0,0,0,0.6)'; ctx.shadowBlur = Wd * 0.03;
      ctx.font = `800 ${Wd * 0.050}px Poppins, Arial, sans-serif`;
      ctx.fillStyle = '#ffffff';
      ctx.textAlign = 'left';
      ctx.fillText('FAKTA DI BALIK JENDELA', Wd * 0.075, H * 0.10);
      ctx.font = `600 ${Wd * 0.028}px Poppins, Arial, sans-serif`;
      ctx.fillStyle = '#9fd0ee';
      ctx.fillText('lubang kecil · tugas besar', Wd * 0.075, H * 0.133);
      ctx.restore();
    },
  };
}
