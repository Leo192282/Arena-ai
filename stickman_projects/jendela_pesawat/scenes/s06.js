// S06 — Lubang menyalurkan tekanan kabin ke rongga: panel luar yang memikul beban.
import { backdrop } from './lib/aircraft.js';
import { drawSection } from './lib/diagram.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#0a1724', bottom: '#0d1d2c' }, ambient: 0.7, sunDir: [-0.4, 0.8, 0.4], lightColor: '#bcd8f2', shadow: 0.2 },
  grade: { vignette: 0.5, tint: '#7fa8c8', amount: 0.08 },
};

export default function (S) {
  const { W, cam, at, duration } = S;
  backdrop(W);
  cam.at(0, { pos: [0, 1.35, 5.0], target: [0, 1.2, 0], fov: 43 });
  cam.at(duration, { pos: [0, 1.32, 4.6], target: [0, 1.2, 0], fov: 42 });

  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      drawSection(ctx, Wd, H, {
        t, spread: 0.45, screenLabels: true,
        glow: S.prog(t, at('lubang') - 0.2, at('lubang') + 0.6),
        flow: S.prog(t, at('lubang') + 0.2, at('lubang') + 1.4),
        arrows: S.prog(t, at('tekanan'), at('tekanan') + 1.2) * (1 - S.prog(t, at('tekanan') + 1.4, at('tekanan') + 2.2)),
      });
    },
  };
}
