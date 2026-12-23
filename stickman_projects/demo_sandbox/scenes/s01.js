// S01 — HOOK: malam, Budi cuma mau ambil segelas air.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#060d26', bottom: '#172a55' },
    ambient: 0.9,
    lightColor: '#9fb0ff',
    sunDir: [0.35, 0.8, 0.45],
    shadow: 0.28,
    fog: { color: '#101c40', near: 12, far: 34, max: 0.45 },
  },
  grade: { tint: '#243a7a', amount: 0.13, vignette: 0.42 },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  // Ruang tamu malam
  const r = props.room(W, { w: 8, d: 7, h: 3.2, wall: '#2b3350', floor: '#241f2e', rug: '#3b2f4a' });
  props.windowOn(W, r.back, { x: -1.9, y: 1.35, size: [1.5, 1.3], sky: ['#0b1330', '#22396b'], curtain: '#33406e', moon: true });
  props.doorOn(W, r.back, { x: 1.5, color: '#1d2440' });
  const sofa = props.couch(W, { pos: [1.4, 0, -2.6], color: '#4a3f66', rotY: -18 });
  props.table(W, { pos: [-1.1, 0, -1.4], size: [0.9, 0.5, 0.6] });
  props.lamp(W, { pos: [-2.4, 0, -2.9], on: false });
  props.frameOn(W, r.back, { x: 3.0, y: 1.7, size: [0.5, 0.6] });

  // Cahaya bulan dari jendela
  W.light({ pos: [-1.9, 1.6, -2.4], color: '#9fc4ff', radius: 2.6, intensity: 0.75 });

  // Budi
  const budi = W.character({
    id: 'budi', pos: [-3.4, 0, 1.4], yaw: 78,
    style: { shirt: '#2fa39a', hair: 'short', hairColor: '#2b2118', skin: '#f0c9a5' },
  });
  const tStop = Math.max(1.2, at('air') - 0.9);
  budi.act([
    { t: 0, pose: 'walk' },
    { t: tStop, pose: 'idle', blend: 0.3 },
    { t: tStop + 0.4, pose: 'stand', blend: 0.3 },
  ]);
  budi.move([{ t: 0, v: [-3.4, 0, 1.4] }, { t: tStop, v: [-0.4, 0, 0.3], ease: 'inOutSine' }]);
  budi.turn([{ t: 0, v: 78 }, { t: tStop + 0.2, v: 20 }, { t: duration, v: 6 }]);
  budi.face([
    { t: 0, eyes: 'half', mouth: 'flat' },
    { t: tStop, eyes: 'normal', mouth: 'flat', look: [1, 0] },
  ]);

  // Kamera: establish → arc turun ke Budi → dorong pelan
  cam.shot(0, { target: [0.2, 1.0, -0.8], yaw: 18, pitch: 9, dist: 4.6, fov: 46 });
  cam.shot(at('malam') + 1.1, { target: budi, yaw: 30, pitch: 6, dist: 4.3, fov: 44 });
  cam.hold(at('malam') + 1.1, 0.25);
  cam.shot(duration, { target: budi, yaw: 10, pitch: 4, dist: 3.5, fov: 42, ease: 'outCubic' });
}
