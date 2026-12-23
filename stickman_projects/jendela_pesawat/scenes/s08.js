// S08 — Terungkap: lubang itu bernama bleed hole, memang sengaja dibuat.
import { cabin, label, leader } from './lib/aircraft.js';
import { drawHoleZoom } from './lib/diagram.js';
import { BEATS as b, local } from './lib/beats.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#0a1622', bottom: '#16283a' },
    ambient: 0.8,
    sunDir: [-0.4, 0.75, 0.45],
    lightColor: '#e8f1fb',
    shadow: 0.26,
  },
  grade: { tint: '#9dc3e0', amount: 0.08, vignette: 0.34 },
};

const START = 68.67;

export default function (S) {
  const { W, cam, at, duration } = S;

  cabin(W, S.props, { windowZ: 0, seatColor: '#3f5170' });
  W.light({ pos: [0, 2.2, 0], color: '#fff3dd', radius: 4.5, intensity: 0.75 });

  const pax = W.character({
    id: 'pax', pos: [-0.88, 0, 0.85], yaw: 40, height: 1.72,
    style: { shirt: '#2f4a6b', hair: 'side', hairColor: '#2b1f16', skin: '#e0b088', body: 'shirt' },
  });
  pax.act([
    { t: 0, pose: 'think' },
    { t: 1.2, pose: 'shrug', blend: 0.35 },
    { t: local(b.bleed, START) - 0.2, pose: 'surprised', blend: 0.3 },
    { t: local(b.bleed, START) + 0.8, pose: 'pointUp', blend: 0.3 },
    { t: local(b.sengaja, START) + 0.4, pose: 'cheer', blend: 0.35 },
  ]);
  pax.face([
    { t: 0, eyes: 'normal', mouth: 'flat', brows: 'worried' },
    { t: 1.3, eyes: 'wide', mouth: 'o', brows: 'raised' },
    { t: local(b.bleed, START) + 0.5, eyes: 'normal', mouth: 'smile', brows: 'flat' },
    { t: local(b.sengaja, START) + 0.2, eyes: 'happy', mouth: 'grin', brows: 'raised' },
  ]);

  const att = W.character({
    id: 'att', pos: [0.12, 0, 1.15], yaw: 285, height: 1.68,
    style: { shirt: '#8a2d3a', hair: 'bun', hairColor: '#241a12', skin: '#d8a480', body: 'shirt' },
  });
  att.act([{ t: 0, pose: 'stand', blend: 0 }, { t: 1.4, pose: 'point', blend: 0.3 }, { t: local(b.sengaja, START), pose: 'wave', blend: 0.35 }]);
  att.face([{ t: 0, eyes: 'normal', mouth: 'smile', brows: 'flat' }]);
  att.reach([{ hand: 'L', target: [-1.6, 1.2, 0.1], from: 0, to: duration }]);

  cam.at(0, { pos: [1.45, 1.7, 3.95], target: [-0.7, 1.03, 0.55], fov: 44 });
  cam.at(local(b.bleed, START) + 0.3, { pos: [1.3, 1.55, 3.05], target: [-1.2, 1.1, 0.4], fov: 42, ease: 'inOutCubic' });
  cam.hold(local(b.bleed, START) + 0.35, 0.2);
  cam.at(local(b.sengaja, START), { pos: [1.4, 1.55, 3.3], target: { obj: 'pax', offset: [0, 1.05, 0] }, fov: 43, ease: 'inOutCubic' });
  cam.at(duration, { pos: [1.45, 1.5, 3.6], target: { obj: 'pax', offset: [0, 1.02, 0] }, fov: 43 });

  return {
    update() {},
    overlay(ctx, t, Wd, H) {
      drawHoleZoom(ctx, Wd, H, Wd * 0.245, H * 0.175, Wd * 0.115, S.prog(t, local(b.bleed, START), local(b.bleed, START) + 0.9));
    },
  };
}
