// S05 — Beda tekanan kabin dan luar menekan keluar (± 8 psi).
import { backdrop } from './lib/aircraft.js';
import { drawSection } from './lib/diagram.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#0a1724', bottom: '#0d1d2c' }, ambient: 0.7, sunDir: [-0.4, 0.8, 0.4], lightColor: '#bcd8f2', shadow: 0.2 },
  grade: { vignette: 0.5, tint: '#7fa8c8', amount: 0.08 },
};

export default function (S) {
  const { W, cam, duration } = S;
  backdrop(W);
  cam.at(0, { pos: [0, 1.35, 5.4], target: [0, 1.2, 0], fov: 44 });
  cam.at(duration, { pos: [0, 1.3, 4.9], target: [0, 1.2, 0], fov: 43 });

  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      drawSection(ctx, Wd, H, {
        t, spread: 0.15, screenLabels: true,
        arrows: S.prog(t, 0.5, 1.8),
      });
    },
  };
}
