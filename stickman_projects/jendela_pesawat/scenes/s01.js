// S01 — Penumpang menemukan lubang itu, mengira kacanya retak, lalu panik.
import { cabin } from './lib/aircraft.js';
import { BEATS as b, local } from './lib/beats.js';

export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#0a1622', bottom: '#16283a' },
    ambient: 0.78,
    sunDir: [-0.4, 0.75, 0.45],
    lightColor: '#e8f1fb',
    shadow: 0.26,
  },
  grade: { tint: '#9dc3e0', amount: 0.08, vignette: 0.34 },
};

const START = 6.53;

export default function (S) {
  const { W, cam, at, duration } = S;

  const c = cabin(W, S.props, { windowZ: 0, seatColor: '#3f5170' });
  W.light({ pos: [0, 2.2, 0], color: '#fff3dd', radius: 4.5, intensity: 0.75 });

  const pax = W.character({
    id: 'pax', pos: [-0.88, 0, 0.85], yaw: -88, height: 1.72,
    style: { shirt: '#2f4a6b', hair: 'side', hairColor: '#2b1f16', skin: '#e0b088', body: 'shirt' },
  });
  pax.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: 1.2, pose: 'think', blend: 0.3 },
    { t: 2.4, pose: 'pointUp', blend: 0.25 },
    { t: local(b.retak, START) - 0.3, pose: 'scared', blend: 0.25 },
    { t: local(b.retak, START) + 0.8, pose: 'surprised', blend: 0.25 },
    { t: local(b.panik, START) - 0.6, pose: 'scared', blend: 0.3 },
    { t: local(b.panik, START) + 0.9, pose: 'handsHips', blend: 0.4 },
    { t: local(b.panik, START) + 2.2, pose: 'think', blend: 0.35 },
  ]);
  pax.face([
    { t: 0, eyes: 'normal', mouth: 'flat', look: [-0.5, 0] },
    { t: 1.2, eyes: 'wide', mouth: 'o', brows: 'raised', look: [-0.6, 0] },
    { t: 2.6, eyes: 'wide', mouth: 'open', brows: 'raised', look: [-0.7, 0.1] },
    { t: local(b.retak, START), eyes: 'wide', mouth: 'scream', brows: 'worried' },
    { t: local(b.retak, START) + 1.0, eyes: 'scared', mouth: 'o', brows: 'worried' },
    { t: local(b.panik, START), eyes: 'scared', mouth: 'scream', brows: 'worried', look: [0.4, 0] },
    { t: local(b.panik, START) + 1.2, eyes: 'normal', mouth: 'flat', brows: 'worried', look: [-0.5, 0] },
  ]);
  pax.turn([
    { t: 0, v: -88 },
    { t: 1.4, v: -72 },
    { t: local(b.retak, START) + 0.4, v: -58 },
    { t: local(b.panik, START) - 0.3, v: -20 },
    { t: local(b.panik, START) + 0.3, v: 42 },
    { t: local(b.panik, START) + 1.6, v: 20 },
  ]);
  // menempelkan tangan ke jendela
  pax.reach([{ hand: 'L', target: [-1.62, 1.1, 0.1], from: 0.6, to: local(b.panik, START) - 0.3 }]);

  cam.at(0, { pos: [1.45, 1.62, 3.9], target: [-0.9, 1.02, 0.45], fov: 43 });
  cam.at(1.8, { pos: [1.05, 1.5, 3.0], target: [-1.2, 1.1, 0.35], fov: 42, ease: 'inOutCubic' });
  cam.hold(1.9, 0.2);
  cam.at(local(b.retak, START) + 0.2, { pos: [0.95, 1.5, 2.9], target: { obj: 'pax', offset: [0, 1.12, 0] }, fov: 42, ease: 'inOutCubic' });
  cam.at(local(b.panik, START) + 0.3, { pos: [1.3, 1.55, 3.05], target: { obj: 'pax', offset: [0, 1.08, 0] }, fov: 42, ease: 'outCubic' });
  cam.at(duration, { pos: [1.42, 1.5, 3.35], target: { obj: 'pax', offset: [0, 1.05, 0] }, fov: 42 });
}
