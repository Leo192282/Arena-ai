// S03 — Tiga panel akrilik. Ditutup dengan zoom ke panel tengah + aliran udara.
import { backdrop } from './lib/aircraft.js';
import { drawSection } from './lib/diagram.js';
import { BEATS as b, local } from './lib/beats.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#0a1724', bottom: '#0d1d2c' }, ambient: 0.7, sunDir: [-0.4, 0.8, 0.4], lightColor: '#bcd8f2', shadow: 0.2 },
  grade: { vignette: 0.5, tint: '#7fa8c8', amount: 0.08 },
};

const START = 16.93;

export default function (S) {
  const { W, cam, at, duration } = S;
  backdrop(W);
  cam.at(0, { pos: [0, 1.4, 6.0], target: [0, 1.2, 0], fov: 44 });
  cam.at(duration, { pos: [0, 1.3, 5.2], target: [0, 1.2, 0], fov: 43 });

  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      const spread = S.tween(t, 0.2, 1.5, 0, 1, 'inOutCubic');
      // dua tahap: lebar (0–6,3 dtk) → zoom ke panel tengah (6,3 dtk ke akhir)
      const zoom = S.tween(t, 6.3, 8.6, 1, 1.28, 'inOutCubic');
      const focus = S.tween(t, 6.3, 8.6, 0.5, 0.5, 'inOutCubic');
      drawSection(ctx, Wd, H, {
        t, spread, zoom, focus,
        screenLabels: zoom < 1.2,
        labels: t > local(b.tengah, START) - 0.6 ? 'layers' : 'none',
        glow: t > 8.8 ? S.prog(t, 8.8, 9.8) * 0.6 : 0,
        flow: S.prog(t, 9.2, 10.4) * 0.9,
        note: t > 9.4 ? 'rongga tipis antarpanel' : null,
      });
    },
  };
}
