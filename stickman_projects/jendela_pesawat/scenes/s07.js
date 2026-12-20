// S07 — Lubang membuang uap air: tanpa itu rongga berembun lalu membeku.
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
  cam.at(0, { pos: [0, 1.35, 4.8], target: [0, 1.2, 0], fov: 43 });
  cam.at(duration, { pos: [0, 1.32, 4.4], target: [0, 1.2, 0], fov: 42 });

  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      const dropsIn = S.prog(t, 0, 1.6);
      const vent = S.prog(t, at('membuang') + 0.2, at('membuang') + 1.8);
      drawSection(ctx, Wd, H, {
        t, spread: 0.5, screenLabels: true,
        drops: dropsIn * (1 - vent),
        frost: S.prog(t, at('membeku') - 0.4, at('membeku') + 1.0) * (1 - vent),
        glow: vent,
        flow: vent,
      });
    },
  };
}
