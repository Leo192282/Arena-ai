// S02 — Mandor keras: "Setiap sambungan harus rapat." Lalu dia melihat celah 2 mm dan meledak.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#8fc4e8', bottom: '#f2ead6' },
    ambient: 0.9,
    sunDir: [-0.4, 0.85, 0.35],
    lightColor: '#fff2da',
    shadow: 0.24,
  },
  grade: { vignette: 0.26 },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const Z = 0;
  props.ground(W, { color: '#c9b98a', hillColor: '#b3a274' });
  W.plane({ pos: [0, 0.01, Z], size: [40, 4.2], color: '#9c9282', seg: 2, outline: false });
  for (let i = -12; i <= 12; i++) W.box({ pos: [i * 1.15, 0.02, Z], size: [0.28, 0.16, 2.5], color: '#6b5138' });
  for (const dz of [-0.75, 0.75]) W.box({ pos: [0, 0.19, Z + dz], size: [34, 0.09, 0.12], color: '#b9bec6', mat: 'steel' });
  // celah yang dia sisakan
  W.box({ pos: [0.35, 0.2, Z - 0.75], size: [0.34, 0.1, 0.125], color: '#cfd4dc', mat: 'steel' });
  W.box({ pos: [0.35, 0.2, Z + 0.75], size: [0.34, 0.1, 0.125], color: '#cfd4dc', mat: 'steel' });
  // palu tergeletak
  W.box({ pos: [1.1, 0.03, Z - 1.5], size: [0.3, 0.05, 0.09], color: '#4a4f58', rot: [0, 30, 0] });

  const hero = W.character({
    id: 'hero', pos: [-0.15, 0, Z - 1.15], yaw: 24, height: 1.7,
    style: { shirt: '#f2a33c', hat: 'helmet', hatColor: '#f2c230', hair: 'short', skin: '#e8b98f', beard: 'stubble' },
  });
  hero.act([
    { t: 0, pose: 'crouch', blend: 0 },
    { t: at('celah') + 0.5, pose: 'reach', blend: 0.25 },
    { t: at('anjlok') - 0.3, pose: 'stand', blend: 0.3 },
    { t: at('bentaknya') + 0.3, pose: 'scared', blend: 0.3 },
  ]);
  hero.face([
    { t: 0, eyes: 'normal', mouth: 'flat', look: [0, -0.4] },
    { t: at('rapat'), eyes: 'half', mouth: 'flat', brows: 'worried', look: [0, -0.3] },
    { t: at('bentaknya'), eyes: 'wide', mouth: 'o', brows: 'raised' },
  ]);

  const boss = W.character({
    id: 'boss', pos: [-2.6, 0, Z + 1.5], yaw: 300, height: 1.78,
    style: { shirt: '#3c4a5c', hat: 'cap', hatColor: '#243040', hair: 'short', skin: '#d9a976', beard: 'full' },
  });
  const tBoss = Math.max(0.6, at('keras') - 0.4);
  boss.act([
    { t: 0, pose: 'handsHips' },
    { t: tBoss, pose: 'point', blend: 0.3 },
    { t: at('anjlok') - 0.2, pose: 'angry', blend: 0.3 },
    { t: at('anjlok') + 0.6, pose: 'pointUp', blend: 0.3 },
  ]);
  boss.move([{ t: 0, v: [-2.6, 0, Z + 1.5] }, { t: at('anjlok') - 0.6, v: [-1.2, 0, Z + 0.9], ease: 'inOutSine' }]);
  boss.turn([{ t: 0, v: 300 }, { t: at('anjlok') - 0.6, v: 332 }]);
  boss.face([
    { t: 0, eyes: 'angry', mouth: 'flat', brows: 'angry' },
    { t: at('rapat'), eyes: 'angry', mouth: 'open', brows: 'angry' },
    { t: at('anjlok') + 0.1, eyes: 'angry', mouth: 'scream', brows: 'angry' },
  ]);

  // bayangan/gerak: mandor menunjuk celah, lalu menunjuk pekerja
  boss.reach([{ hand: 'R', target: [0.35, 0.35, Z - 0.7], from: at('rapat') - 0.2, to: at('anjlok') - 0.2 }]);

  // Kamera: aturan (dua orang) → celah close → wajah mandor marah → reaksi pekerja
  cam.at(0, { pos: [0.4, 1.9, 5.0], target: [-0.9, 1.1, 0.2], fov: 45 });
  cam.at(tBoss + 0.3, { pos: [-0.4, 1.7, 4.0], target: [-1.1, 1.15, 0.6], fov: 43, ease: 'inOutSine' });
  cam.at(at('celah') + 0.3, { pos: [1.0, 0.7, 2.0], target: [0.35, 0.25, Z - 0.5], fov: 38, ease: 'inOutCubic' });
  cam.hold(at('celah') + 0.35, 0.2);
  cam.at(at('anjlok') + 0.2, { pos: [-0.1, 2.0, 4.2], target: { obj: 'boss', offset: [0, 1.35, 0] }, fov: 43, ease: 'inOutCubic' });
  cam.at(at('dua') + 0.4, { pos: [1.6, 1.8, 3.4], target: { obj: 'hero', offset: [0, 1.15, 0] }, fov: 42, ease: 'inOutCubic' });
  cam.at(duration, { pos: [0.6, 1.9, 3.8], target: { obj: 'hero', offset: [0, 1.1, 0] }, fov: 43 });
}
