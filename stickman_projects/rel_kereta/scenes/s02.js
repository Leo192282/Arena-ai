// S02 — Pekerja lain menertawakan: "tukang bikin lubang".
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#9dcbee', bottom: '#f4ecd8' },
    ambient: 0.9,
    sunDir: [0.4, 0.85, 0.35],
    lightColor: '#fff1d6',
    shadow: 0.22,
  },
  grade: { vignette: 0.24 },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const Z = 0;
  props.ground(W, { color: '#c9b98a', hillColor: '#b3a274' });
  W.plane({ pos: [0, 0.01, Z], size: [40, 4.2], color: '#9c9282', seg: 2, outline: false });
  for (let i = -12; i <= 12; i++) W.box({ pos: [i * 1.15, 0.02, Z], size: [0.28, 0.16, 2.5], color: '#6b5138' });
  for (const dz of [-0.75, 0.75]) W.box({ pos: [0, 0.19, Z + dz], size: [34, 0.09, 0.12], color: '#b9bec6', mat: 'steel' });
  // gerobak alat
  W.box({ pos: [2.6, 0, Z + 1.3], size: [1.1, 0.5, 0.6], color: '#6d7a52' });
  W.cylinder({ pos: [2.3, 0.6, Z + 1.3], r: 0.14, h: 0.32, color: '#8a6a3f', sides: 10 });

  const tLaugh = Math.max(0.6, at('menertawakan'));
  const hero = W.character({
    id: 'hero', pos: [0.2, 0, Z - 0.9], yaw: 14, height: 1.7,
    style: { shirt: '#f2a33c', hat: 'helmet', hatColor: '#f2c230', hair: 'short', skin: '#e8b98f', beard: 'stubble' },
  });
  hero.act([{ t: 0, pose: 'holdUp', blend: 0 }, { t: tLaugh, pose: 'handsHips', blend: 0.3 }, { t: duration - 0.6, pose: 'stand', blend: 0.3 }]);
  hero.face([
    { t: 0, eyes: 'normal', mouth: 'flat' },
    { t: tLaugh, eyes: 'half', mouth: 'flat', brows: 'flat' },
    { t: duration - 1.2, eyes: 'normal', mouth: 'smile', brows: 'flat' },
  ]);

  const a = W.character({
    id: 'wA', pos: [-1.5, 0, Z + 1.6], yaw: 330, height: 1.72,
    style: { shirt: '#7f9ab5', hat: 'helmet', hatColor: '#e8e8ee', hair: 'buzz', skin: '#d9a976' },
  });
  const b = W.character({
    id: 'wB', pos: [-2.5, 0, Z + 2.5], yaw: 322, height: 1.64,
    style: { shirt: '#5f7f6a', hair: 'curly', hairColor: '#241a12', skin: '#eabf95', beard: 'stubble' },
  });
  a.act([{ t: 0, pose: 'laughHard', speed: 1.0, blend: 0 }, { t: tLaugh + 0.6, pose: 'point', blend: 0.3 }]);
  a.face([{ t: 0, eyes: 'happy', mouth: 'grin', brows: 'raised' }, { t: tLaugh + 0.6, eyes: 'half', mouth: 'smirk' }]);
  b.act([{ t: 0, pose: 'laugh', speed: 0.9, blend: 0 }, { t: tLaugh + 0.5, pose: 'handsHips', blend: 0.3 }]);
  b.face([{ t: 0, eyes: 'happy', mouth: 'grin' }, { t: tLaugh + 0.5, eyes: 'half', mouth: 'smirk' }]);

  // Kamera: tawa dua pekerja → wajah hero (diam, tidak membalas)
  cam.shot(0, { target: [-1.4, 1.3, Z + 1.8], yaw: 26, pitch: 6, dist: 4.2, fov: 45 });
  cam.shot(tLaugh, { target: a, yaw: 16, pitch: 4, dist: 3.2, fov: 43, ease: 'inOutCubic' });
  cam.hold(tLaugh, 0.25);
  cam.shot(at('lubang'), { target: { obj: 'hero', offset: [0, 1.2, 0] }, yaw: -6, pitch: 3, dist: 2.2, fov: 41, ease: 'outCubic' });
  cam.shot(duration, { target: { obj: 'hero', offset: [0, 1.2, 0] }, yaw: 8, pitch: 4, dist: 2.6, fov: 42 });
}
