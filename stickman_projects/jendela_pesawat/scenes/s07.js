// S07 — Lubang membuang uap air dari rongga: tanpa itu berembun lalu membeku.
import { backdrop } from './lib/aircraft.js';
import { drawSection } from './lib/diagram.js';
import { BEATS as b, local } from './lib/beats.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#0a1724', bottom: '#0d1d2c' }, ambient: 0.7, sunDir: [-0.4, 0.8, 0.4], lightColor: '#bcd8f2', shadow: 0.2 },
  grade: { vignette: 0.5, tint: '#7fa8c8', amount: 0.08 },
};

const START = 53.93;

export default function (S) {
  const { W, cam, at, duration } = S;
  backdrop(W);
  cam.at(0, { pos: [0, 1.35, 4.8], target: [0, 1.2, 0], fov: 43 });
  cam.at(duration, { pos: [0, 1.32, 4.4], target: [0, 1.2, 0], fov: 42 });

  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      const dropsIn = S.prog(t, 0, 1.4);
      const vent = S.prog(t, local(b.membuang, START) + 0.1, local(b.membuang, START) + 1.6);
      // kamera diagram bergerak: masuk ke rongga saat embun, menjauh saat dibuang
      const zoom = S.tween(t, 0, local(b.membuang, START) + 1.4, 1.10, 1.34, 'inOutSine')
        * (1 - 0.14 * vent);
      drawSection(ctx, Wd, H, {
        t, spread: 0.55, zoom, focus: 0.78, screenLabels: true,
        drops: dropsIn * (1 - vent),
        frost: S.prog(t, local(b.membeku, START) - 0.4, local(b.membeku, START) + 1.0) * (1 - vent),
        glow: vent,
        flow: vent,
        note: vent > 0.5 ? 'uap air keluar lewat lubang' : (dropsIn > 0.5 ? 'rongga berembun' : null),
      });
    },
  };
}
