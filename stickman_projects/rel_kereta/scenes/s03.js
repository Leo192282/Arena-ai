// S03 — Ditertawakan ("tukang bikin masalah"), tapi dia tetap mengerjakan celahnya sepanjang jalur.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#9dcbee', bottom: '#f4ecd8' },
    ambient: 0.92,
    sunDir: [0.45, 0.85, 0.3],
    lightColor: '#fff1d6',
    shadow: 0.22,
  },
  grade: { vignette: 0.24 },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const Z = 0;
  props.ground(W, { color: '#c9b98a', hillColor: '#b3a274' });
  W.plane({ pos: [0, 0.01, Z], size: [46, 4.2], color: '#9c9282', seg: 2, outline: false });
  for (let i = -14; i <= 14; i++) W.box({ pos: [i * 1.15, 0.02, Z], size: [0.28, 0.16, 2.5], color: '#6b5138' });
  for (const dz of [-0.75, 0.75]) W.box({ pos: [0, 0.19, Z + dz], size: [40, 0.09, 0.12], color: '#b9bec6', mat: 'steel' });
  // gerobak alat + tumpukan bantalan cadangan
  W.box({ pos: [2.6, 0, Z + 1.4], size: [1.1, 0.5, 0.6], color: '#6d7a52' });
  W.cylinder({ pos: [2.3, 0.6, Z + 1.4], r: 0.14, h: 0.32, color: '#8a6a3f', sides: 10 });
  for (let i = 0; i < 3; i++) W.box({ pos: [3.4, 0.16 * i + 0.08, Z + 2.4], size: [2.2, 0.16, 0.25], color: '#6b5138' });

  const tLaugh = Math.max(0.5, at('menertawakan'));
  const a = W.character({
    id: 'wA', pos: [-1.5, 0, Z + 1.6], yaw: 330, height: 1.72,
    style: { shirt: '#7f9ab5', hat: 'helmet', hatColor: '#e8e8ee', hair: 'buzz', skin: '#d9a976' },
  });
  const b = W.character({
    id: 'wB', pos: [-2.5, 0, Z + 2.5], yaw: 322, height: 1.64,
    style: { shirt: '#5f7f6a', hair: 'curly', hairColor: '#241a12', skin: '#eabf95', beard: 'stubble' },
  });
  a.act([{ t: 0, pose: 'laughHard', speed: 1.0, blend: 0 }, { t: tLaugh + 0.8, pose: 'point', blend: 0.3 }]);
  a.face([{ t: 0, eyes: 'happy', mouth: 'grin', brows: 'raised' }, { t: tLaugh + 0.8, eyes: 'half', mouth: 'smirk' }]);
  b.act([{ t: 0, pose: 'laugh', speed: 0.9, blend: 0 }, { t: tLaugh + 0.7, pose: 'handsHips', blend: 0.3 }]);
  b.face([{ t: 0, eyes: 'happy', mouth: 'grin' }, { t: tLaugh + 0.7, eyes: 'half', mouth: 'smirk' }]);

  // si pekerja: tidak membalas, berjalan menyusuri jalur sambil memaku tiap sambungan
  const hero = W.character({
    id: 'hero', pos: [0.6, 0, Z - 1.0], yaw: 250, height: 1.7,
    style: { shirt: '#f2a33c', hat: 'helmet', hatColor: '#f2c230', hair: 'short', skin: '#e8b98f', beard: 'stubble' },
  });
  hero.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: tLaugh + 0.2, pose: 'walk' },
    { t: at('sambungan') - 0.6, pose: 'crouch', blend: 0.3 },
    { t: at('jalur') - 0.4, pose: 'walk' },
  ]);
  hero.move([
    { t: tLaugh + 0.2, v: [0.6, 0, Z - 1.0] },
    { t: at('sambungan') - 0.6, v: [1.9, 0, Z - 1.0], ease: 'inOutSine' },
    { t: at('jalur') - 0.4, v: [2.6, 0, Z - 1.0], ease: 'inOutSine' },
  ]);
  hero.turn([{ t: 0, v: 200 }, { t: tLaugh + 0.2, v: 250 }]);
  hero.face([
    { t: 0, eyes: 'half', mouth: 'flat', brows: 'flat' },
    { t: tLaugh + 0.6, eyes: 'normal', mouth: 'flat', look: [0, -0.3] },
    { t: at('jalur') - 0.3, eyes: 'normal', mouth: 'smile' },
  ]);

  // Kamera: tawa dua pekerja → wajah hero (diam) → dia kerja di kejauhan (lebar)
  cam.at(0, { pos: [-0.2, 1.85, 4.8], target: [-1.6, 1.25, 1.8], fov: 44 });
  cam.at(tLaugh + 0.4, { pos: [-0.9, 1.7, 3.6], target: [-1.8, 1.3, 1.9], fov: 42, ease: 'inOutSine' });
  cam.at(at('masalah') + 0.2, { pos: [2.4, 1.6, 4.0], target: { obj: 'hero', offset: [0, 1.15, 0] }, fov: 43, ease: 'inOutCubic' });
  cam.at(at('sambungan') - 0.2, { pos: [3.2, 1.4, 3.2], target: [2.0, 0.7, -0.9], fov: 42, ease: 'inOutCubic' });
  cam.at(duration, { pos: [4.6, 2.4, 7.4], target: [2.0, 0.8, -0.6], fov: 46 });
}
