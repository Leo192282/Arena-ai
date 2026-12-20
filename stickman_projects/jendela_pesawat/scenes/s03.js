// S03 — Tiga panel akrilik: luar, tengah (berlubang), dan panel tipis pelindung.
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
  cam.at(0, { pos: [0, 1.4, 6.0], target: [0, 1.2, 0], fov: 44 });
  cam.at(duration, { pos: [0, 1.3, 5.2], target: [0, 1.2, 0], fov: 43 });

  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      const spread = S.tween(t, 0.3, 1.6, 0, 1, 'inOutCubic');
      drawSection(ctx, Wd, H, {
        t, spread, screenLabels: false,
        labels: 'layers',
      });
    },
  };
}
