// S05 — Beda tekanan kabin dan luar (± 8 psi): panah + badge angka.
import { backdrop } from './lib/aircraft.js';
import { drawSection } from './lib/diagram.js';
import { BEATS as b, local } from './lib/beats.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#0a1724', bottom: '#0d1d2c' }, ambient: 0.7, sunDir: [-0.4, 0.8, 0.4], lightColor: '#bcd8f2', shadow: 0.2 },
  grade: { vignette: 0.5, tint: '#7fa8c8', amount: 0.08 },
};

const START = 39.87;

export default function (S) {
  const { W, cam, at, duration } = S;
  backdrop(W);
  cam.at(0, { pos: [0, 1.35, 5.4], target: [0, 1.2, 0], fov: 44 });
  cam.at(duration, { pos: [0, 1.3, 4.9], target: [0, 1.2, 0], fov: 43 });

  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      drawSection(ctx, Wd, H, {
        t, spread: 0.35, screenLabels: true,
        zoom: S.tween(t, 0.2, 4.0, 1, 1.10, 'inOutSine'),
        focus: 0.5,
        arrows: S.prog(t, 0.5, 1.8),
        badge: t > local(b.delapan, START) - 0.3 ? '± 8 psi' : null,
      });
    },
  };
}
