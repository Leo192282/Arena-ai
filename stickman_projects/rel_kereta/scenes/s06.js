// S06 — Penjelasan: baja memuai. Dua milimeter itu ruang yang disengaja, bukan kesalahan.
export const meta = {
  mode: '3d',
  world: {
    sky: { top: '#f3d3a0', bottom: '#fbeacc' },
    ambient: 0.88,
    sunDir: [0.25, 0.9, 0.3],
    lightColor: '#ffd9a8',
    shadow: 0.22,
  },
  grade: { tint: '#ffb867', amount: 0.14, vignette: 0.3 },
};

export default function (S) {
  const { W, cam, props, at, duration } = S;

  const Z = 0;
  props.ground(W, { color: '#d8c191', hillColor: '#c2a877' });
  W.plane({ pos: [0, 0.01, Z], size: [34, 3.4], color: '#a89d88', seg: 2, outline: false });
  for (let i = -10; i <= 10; i++) W.box({ pos: [i * 1.15, 0.02, Z], size: [0.28, 0.16, 2.3], color: '#6b5138' });
  for (const dz of [-0.72, 0.72]) W.box({ pos: [0, 0.19, Z + dz], size: [30, 0.09, 0.12], color: '#b9bec6', mat: 'steel' });

  // sambungan dengan celah yang menyempit saat memuai
  const gap0 = 0.07;
  const mkEnd = (dir, x0) => {
    const seg = W.box({ pos: [x0, 0.2, Z + 0.72], size: [2.4, 0.09, 0.12], color: '#cfd4dc', mat: 'steel' });
    seg.update = (t, o) => {
      const k = S.tween(t, at('memuai') - 0.4, at('memuai') + 1.6, 0, 1, 'inOutSine');
      o.pos = [x0 + (gap0 / 2) * k * dir, 0.2, Z + 0.72];
      o.color = k > 0.55 ? '#e8b27a' : '#cfd4dc';
    };
    W.updaters.push(seg);
  };
  mkEnd(-1, -1.2 - gap0 / 2);
  mkEnd(1, 1.2 + gap0 / 2);

  const hero = W.character({
    id: 'hero', pos: [-1.0, 0, Z - 3.0], yaw: 10, height: 1.7,
    style: { shirt: '#f2a33c', hat: 'helmet', hatColor: '#f2c230', hair: 'short', skin: '#e8b98f', beard: 'stubble' },
  });
  const boss = W.character({
    id: 'boss', pos: [1.3, 0, Z - 3.1], yaw: -6, height: 1.78,
    style: { shirt: '#3c4a5c', hat: 'cap', hatColor: '#243040', hair: 'short', skin: '#c79670', beard: 'full' },
  });
  hero.act([
    { t: 0, pose: 'stand', blend: 0 },
    { t: at('ruang') - 0.4, pose: 'point', blend: 0.3 },
    { t: at('ular') - 0.8, pose: 'handsHips', blend: 0.3 },
  ]);
  hero.face([
    { t: 0, eyes: 'normal', mouth: 'flat', look: [0, -0.4] },
    { t: at('ruang') - 0.4, eyes: 'normal', mouth: 'smile', look: [0, -0.3] },
    { t: at('ular') - 0.8, eyes: 'half', mouth: 'flat', brows: 'flat' },
  ]);
  boss.act([
    { t: 0, pose: 'handsHips', blend: 0 },
    { t: at('memuai') + 0.2, pose: 'think', blend: 0.35 },
    { t: at('ular') - 0.8, pose: 'idle', blend: 0.35 },
  ]);
  boss.face([
    { t: 0, eyes: 'angry', mouth: 'flat', brows: 'angry' },
    { t: at('memuai') + 0.6, eyes: 'wide', mouth: 'o', brows: 'raised' },
    { t: at('ular') - 0.8, eyes: 'sad', mouth: 'flat', brows: 'sad' },
  ]);

  // sisa kereta: gerbong keluar jalur + rel bengkok di latar (bukti)
  const wreck = W.group({ id: 'wreck', pos: [4.4, 0, Z - 1.7], rot: [0, -22, -8] });
  W.box({ parent: wreck, pos: [0, 0.42, 0], size: [3.2, 0.7, 1.45], color: '#7a5a3a' });
  W.box({ parent: wreck, pos: [0, 0.78, 0], size: [3.3, 0.1, 1.5], color: '#5c4429' });
  for (const x of [-1.1, 1.1]) for (const z of [-0.6, 0.6]) {
    W.cylinder({ parent: wreck, pos: [x, 0.24, z], r: 0.24, h: 0.12, rot: [90, 0, 0], color: '#22262e', sides: 10 });
  }
  const bent = W.box({ pos: [5.0, 0.2, Z + 0.72], size: [3.0, 0.09, 0.12], color: '#b9bec6', mat: 'steel' });
  bent.update = (t, o) => { o.rot = [0, 18 * S.tween(t, 0, duration, 0, 1, 'inOutSine'), 0]; };
  W.updaters.push(bent);

  // Kamera: dua orang → close sambungan menyempit → wajah mereka → rel bengkok di latar
  cam.at(0, { pos: [0.6, 3.0, 8.6], target: [0.9, 0.75, -0.8], fov: 46 });
  cam.at(at('memuai') - 0.2, { pos: [1.7, 1.15, 3.1], target: [0.15, 0.25, Z + 0.75], fov: 42, ease: 'inOutCubic' });
  cam.hold(at('memuai'), 0.2);
  cam.at(at('dua') - 0.3, { pos: [1.15, 1.0, 2.35], target: [0.05, 0.24, Z + 0.75], fov: 38, ease: 'inOutCubic' });
  cam.at(at('ruang') + 0.2, { pos: [0.5, 1.6, 4.0], target: { obj: 'hero', offset: [0, 1.2, 0] }, fov: 42, ease: 'inOutCubic' });
  cam.at(at('ular') + 0.2, { pos: [2.8, 2.0, 5.8], target: [2.8, 0.55, -1.2], fov: 45, ease: 'inOutCubic' });
  cam.at(duration, { pos: [1.4, 2.6, 7.2], target: [1.4, 0.6, -0.8], fov: 46 });
}
