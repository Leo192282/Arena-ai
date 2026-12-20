// S02 — Dia memanggil pramugari dan menunjuk jendela.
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

const START = 12.47;

export default function (S) {
  const { W, cam, at, duration } = S;

  cabin(W, S.props, { windowZ: 0, seatColor: '#3f5170' });
  W.light({ pos: [0, 2.2, 0], color: '#fff3dd', radius: 4.5, intensity: 0.75 });

  const pax = W.character({
    id: 'pax', pos: [-0.9, 0, 0.85], yaw: 70, height: 1.72,
    style: { shirt: '#2f4a6b', hair: 'side', hairColor: '#2b1f16', skin: '#e0b088', body: 'shirt' },
  });
  pax.act([
    { t: 0, pose: 'surprised' },
    { t: 0.7, pose: 'pointUp', blend: 0.35 },
    { t: 1.7, pose: 'scared', blend: 0.35 },
    { t: local(b.menunjuk, START) - 0.4, pose: 'point', blend: 0.25 },
  ]);
  pax.face([
    { t: 0, eyes: 'scared', mouth: 'scream', brows: 'worried' },
    { t: 1.4, eyes: 'wide', mouth: 'open', brows: 'worried' },
    { t: local(b.menunjuk, START) - 0.3, eyes: 'wide', mouth: 'flat', brows: 'worried', look: [-0.6, 0] },
  ]);
  pax.turn([{ t: 0, v: 70 }, { t: local(b.menunjuk, START), v: 42 }]);
  pax.reach([{ hand: 'R', target: [-1.6, 1.2, 0.12], from: 0.4, to: local(b.menunjuk, START) + 0.4 }]);

  const att = W.character({
    id: 'att', pos: [1.15, 0, 1.0], yaw: 250, height: 1.68,
    style: { shirt: '#8a2d3a', hair: 'bun', hairColor: '#241a12', skin: '#d8a480', body: 'shirt' },
  });
  att.act([{ t: 0, pose: 'walk' }, { t: 1.2, pose: 'crouch', blend: 0.4 }, { t: local(b.menunjuk, START) + 0.5, pose: 'point', blend: 0.3 }]);
  att.move([{ t: 0, v: [1.35, 0, 2.1] }, { t: 1.2, v: [0.16, 0, 1.05], ease: 'outCubic' }]);
  att.turn([{ t: 0, v: 250 }, { t: 1.2, v: 285 }]);
  att.face([
    { t: 0, eyes: 'normal', mouth: 'smile' },
    { t: 1.3, eyes: 'normal', mouth: 'flat', brows: 'raised' },
    { t: local(b.menunjuk, START) - 0.2, eyes: 'wide', mouth: 'o', brows: 'raised' },
    { t: local(b.menunjuk, START) + 1.0, eyes: 'normal', mouth: 'smile', brows: 'flat' },
  ]);

  cam.at(0, { pos: [1.45, 1.72, 3.95], target: [-0.4, 1.05, 0.6], fov: 44 });
  cam.at(1.3, { pos: [1.2, 1.6, 3.15], target: [-0.5, 1.05, 0.6], fov: 43, ease: 'inOutCubic' });
  cam.hold(1.35, 0.2);
  cam.at(local(b.menunjuk, START) + 0.2, { pos: [1.1, 1.55, 2.85], target: [-0.2, 1.05, 0.7], fov: 42, ease: 'inOutCubic' });
  cam.at(duration, { pos: [1.3, 1.55, 3.1], target: [-0.35, 1.05, 0.65], fov: 42 });
}
