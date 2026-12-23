// S06 — Lubang menyalurkan tekanan kabin ke rongga antarpanel (bukan dibuang ke luar).
import { backdrop } from './lib/aircraft.js';
import { drawSection } from './lib/diagram.js';
import { BEATS as b, local } from './lib/beats.js';

export const meta = {
  mode: '3d',
  world: { sky: { top: '#0a1724', bottom: '#0d1d2c' }, ambient: 0.7, sunDir: [-0.4, 0.8, 0.4], lightColor: '#bcd8f2', shadow: 0.2 },
  grade: { vignette: 0.5, tint: '#7fa8c8', amount: 0.08 },
};

const START = 43.83;

export default function (S) {
  const { W, cam, at, duration } = S;
  backdrop(W);
  cam.at(0, { pos: [0, 1.35, 5.0], target: [0, 1.2, 0], fov: 43 });
  cam.at(duration, { pos: [0, 1.32, 4.6], target: [0, 1.2, 0], fov: 42 });

  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      const zoom = S.tween(t, 0, duration, 1.08, 1.26, 'inOutSine');
      drawSection(ctx, Wd, H, {
        t, spread: 0.5, zoom, focus: 0.42, screenLabels: true,
        glow: S.prog(t, local(b.lubang, START) - 0.3, local(b.lubang, START) + 0.6),
        flow: S.prog(t, local(b.lubang, START) + 0.1, local(b.lubang, START) + 1.2),
        arrows: S.prog(t, local(b.tekanan, START), local(b.tekanan, START) + 1.0) * (1 - S.prog(t, local(b.tekanan, START) + 1.3, local(b.tekanan, START) + 2.0)),
        note: t > local(b.lubang, START) + 1.0 ? 'menyamakan tekanan · bukan dibuang ke luar' : null,
      });
    },
  };
}
